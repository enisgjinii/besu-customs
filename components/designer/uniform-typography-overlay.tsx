"use client";

import { useLayoutEffect, useRef } from "react";
import type { DesignerColors, GarmentType, GarmentView } from "@/lib/designer/types";
import {
  getTypographyPlacement,
  type TypographyProfileId,
  type TypographyRole,
  type TypographySpace,
} from "@/lib/designer/typography";

interface UniformTypographyOverlayProps {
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

function TypographyText({
  role,
  value,
  space,
  fontFamily,
  colors,
  typographyProfile,
}: {
  role: TypographyRole;
  value: string;
  space: TypographySpace;
  fontFamily: string;
  colors: DesignerColors;
  typographyProfile?: TypographyProfileId;
}) {
  const placement = getTypographyPlacement(role, value, space, typographyProfile);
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
  // Bottoms-only products and accessories carry no customer typography.
  if (garmentType === "shorts" || garmentType === "accessory") return null;
  if (typographyProfile === "none") return null;

  const showFront = view === "board" || view === "front";
  const showBack = view === "board" || view === "back";

  return (
    <g pointerEvents="none" aria-hidden="true" data-uniform-typography-overlay="true">
      {showFront ? (
        <TypographyText
          role="teamName"
          value={teamName}
          space={coordinateSpace}
          fontFamily={fontFamily}
          colors={colors}
          typographyProfile={typographyProfile}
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
          />
          <TypographyText
            role="number"
            value={playerNumber}
            space={coordinateSpace}
            fontFamily={fontFamily}
            colors={colors}
            typographyProfile={typographyProfile}
          />
        </>
      ) : null}
    </g>
  );
}
