"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DesignerColors, GarmentType, GarmentView } from "@/lib/designer/types";
import {
  getTypographyPlacement,
  measureArtworkTypographyBounds,
  type ArtworkTypographyBounds,
  type TypographyProfileId,
  type TypographyRole,
  type TypographySpace,
} from "@/lib/designer/typography";

interface UniformTypographyOverlayProps {
  artworkUrl?: string;
  view: GarmentView | "board";
  garmentType: GarmentType;
  teamName: string;
  playerName?: string;
  playerNumber?: string;
  fontFamily: string;
  colors: DesignerColors;
  coordinateSpace?: TypographySpace;
  typographyProfile?: TypographyProfileId;
}

const measuredArtwork = new Map<string, Promise<ArtworkTypographyBounds>>();
function artworkBounds(url: string) {
  const cached = measuredArtwork.get(url);
  if (cached) return cached;
  const pending = new Promise<ArtworkTypographyBounds>((resolve) => {
    const image = new window.Image();
    const timeout = window.setTimeout(() => resolve({}), 5000);
    image.crossOrigin = "anonymous";
    image.onload = () => {
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1536; canvas.height = 1024;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) { resolve({}); return; }
        context.drawImage(image, 0, 0, 1536, 1024);
        resolve(measureArtworkTypographyBounds(context.getImageData(0, 0, 1536, 1024).data, 1536, 1024));
      } catch { resolve({}); }
    };
    image.onerror = () => { window.clearTimeout(timeout); resolve({}); };
    image.src = url;
  });
  const oldest = measuredArtwork.keys().next().value;
  if (measuredArtwork.size >= 32 && oldest) measuredArtwork.delete(oldest);
  measuredArtwork.set(url, pending);
  return pending;
}

function TypographyText({
  role,
  value,
  space,
  fontFamily,
  colors,
  typographyProfile,
  measuredBounds,
}: {
  role: TypographyRole;
  value: string;
  space: TypographySpace;
  fontFamily: string;
  colors: DesignerColors;
  typographyProfile?: TypographyProfileId;
  measuredBounds?: ArtworkTypographyBounds;
}) {
  const placement = getTypographyPlacement(role, value, space, typographyProfile, measuredBounds);
  const textRef = useRef<SVGTextElement>(null);
  useLayoutEffect(() => {
    const node = textRef.current;
    if (!node) return;
    const fit = () => {
      node.removeAttribute("textLength");
      const naturalWidth = node.getComputedTextLength();
      if (naturalWidth > 0) node.setAttribute("textLength", String(Math.min(naturalWidth, placement.bounds.width - 10)));
    };
    fit();
    let active = true;
    void document.fonts.ready.then(() => { if (active) fit(); });
    return () => { active = false; };
  }, [placement.text, placement.fontSize, placement.bounds.width, fontFamily]);
  if (!placement.text) return null;

  const isNumber = role === "number";
  return (
    <text
      ref={textRef}
      x={placement.x}
      y={placement.y}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily={fontFamily}
      fontSize={placement.fontSize}
      lengthAdjust="spacingAndGlyphs"
      fontWeight={isNumber ? 900 : 800}
      letterSpacing={isNumber ? "0" : "0.02em"}
      fill={colors.accent}
      stroke={colors.primary}
      strokeWidth={isNumber ? 7 : 4.5}
      paintOrder="stroke fill"
      strokeLinejoin="round"
      data-typography-role={role}
      data-deterministic-typography="true"
      data-exact-customer-text="true"
    >
      {placement.text}
    </text>
  );
}

/**
 * Exact customer wording is rendered by the application after GPT Image 2 creates the garment art.
 * This keeps team/player spelling deterministic through generate, refine, recolor, preview and export.
 */
export function UniformTypographyOverlay({
  artworkUrl,
  view,
  garmentType,
  teamName,
  playerName = "",
  playerNumber = "",
  fontFamily,
  colors,
  coordinateSpace = "view",
  typographyProfile,
}: UniformTypographyOverlayProps) {
  const [measured, setMeasured] = useState<{ url: string; bounds: ArtworkTypographyBounds }>();
  const measure = typographyProfile === "basketball" && Boolean(artworkUrl);
  useEffect(() => {
    if (!measure || !artworkUrl) return;
    let active = true;
    void artworkBounds(artworkUrl).then(bounds => { if (active) setMeasured({ url: artworkUrl, bounds }); });
    return () => { active = false; };
  }, [measure, artworkUrl]);
  const pending = measure && measured?.url !== artworkUrl;
  const measuredBounds = measured?.url === artworkUrl ? measured?.bounds : undefined;
  // Bottoms-only products and accessories carry no customer typography.
  if (garmentType === "shorts" || garmentType === "accessory") return null;
  if (typographyProfile === "none") return null;

  const showFront = view === "board" || view === "front";
  const showBack = view === "board" || view === "back";

  return (
    <g pointerEvents="none" aria-hidden="true" data-uniform-typography-overlay="true" data-artwork-typography-pending={pending ? "true" : undefined}>
      {showFront ? (
        <TypographyText
          role="teamName"
          value={teamName}
          space={coordinateSpace}
          fontFamily={fontFamily}
          colors={colors}
          typographyProfile={typographyProfile}
          measuredBounds={measuredBounds}
        />
      ) : null}
      {showBack ? (
        <>
          <TypographyText
            role="playerName"
            value={playerName}
            space={coordinateSpace}
            fontFamily={fontFamily}
            colors={colors}
            typographyProfile={typographyProfile}
            measuredBounds={measuredBounds}
          />
          <TypographyText
            role="number"
            value={playerNumber}
            space={coordinateSpace}
            fontFamily={fontFamily}
            colors={colors}
            typographyProfile={typographyProfile}
            measuredBounds={measuredBounds}
          />
        </>
      ) : null}
    </g>
  );
}
