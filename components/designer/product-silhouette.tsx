"use client";

import type { PreviewFamily } from "@/lib/designer/products";
import { cn } from "@/lib/utils";

interface ProductSilhouetteProps {
  family: PreviewFamily;
  accent?: string;
  className?: string;
  title?: string;
}

/**
 * Deterministic garment silhouette per product family.
 * Used for product cards and the pre-generation canvas so the preview visibly
 * changes with every product selection — never the same static placeholder
 * for unrelated products. Each family renders a distinct shape; the
 * `data-preview-family` attribute backs the preview-change regression test.
 */
export function ProductSilhouette({ family, accent = "#181816", className, title }: ProductSilhouetteProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={title || `${family} preview`}
      data-preview-family={family}
      className={cn("h-full w-full", className)}
    >
      {renderFamily(family, accent)}
    </svg>
  );
}

function base(fill: string, stroke: string) {
  return { fill, stroke, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
}

function renderFamily(family: PreviewFamily, accent: string) {
  const soft = `${accent}14`;
  const p = base(soft, accent);
  switch (family) {
    case "basketball-jersey":
      return (
        <g>
          <path d="M70 40 L88 28 Q92 44 100 46 Q108 44 112 28 L130 40 L124 78 L128 150 L72 150 L76 78 Z" {...p} />
          <path d="M88 28 Q92 44 100 46 Q108 44 112 28" fill="none" stroke={accent} strokeWidth={3} />
        </g>
      );
    case "track-tank":
      return (
        <g>
          <path d="M76 40 L90 30 Q93 42 100 44 Q107 42 110 30 L124 40 L119 76 L122 150 L78 150 L81 76 Z" {...p} />
        </g>
      );
    case "track-crop":
      return (
        <g>
          <path d="M72 52 L88 40 Q92 52 100 54 Q108 52 112 40 L128 52 L123 84 L121 108 L79 108 L77 84 Z" {...p} />
          <line x1="79" y1="108" x2="121" y2="108" stroke={accent} strokeWidth={4} />
        </g>
      );
    case "sleeved-jersey":
      return (
        <g>
          <path d="M60 52 L86 34 Q90 46 100 48 Q110 46 114 34 L140 52 L156 74 L142 88 L132 78 L134 152 L66 152 L68 78 L58 88 L44 74 Z" {...p} />
        </g>
      );
    case "volleyball-long":
      return (
        <g>
          <path d="M62 52 L86 34 Q90 46 100 48 Q110 46 114 34 L138 52 L150 140 L134 144 L124 80 L124 152 L76 152 L76 80 L66 144 L50 140 Z" {...p} />
        </g>
      );
    case "baseball-jersey":
      return (
        <g>
          <path d="M62 52 L86 34 Q90 46 100 48 Q110 46 114 34 L138 52 L154 72 L141 86 L132 78 L134 152 L66 152 L68 78 L59 86 L46 72 Z" {...p} />
          <line x1="100" y1="48" x2="100" y2="152" stroke={accent} strokeWidth={3} strokeDasharray="5 4" />
        </g>
      );
    case "basketball-shorts":
      return (
        <g>
          <path d="M62 60 L138 60 L132 152 L106 152 L100 96 L94 152 L68 152 Z" {...p} />
          <line x1="62" y1="60" x2="138" y2="60" stroke={accent} strokeWidth={5} />
        </g>
      );
    case "spandex":
      return (
        <g>
          <path d="M70 84 L130 84 L126 132 L104 132 L100 100 L96 132 L74 132 Z" {...p} />
          <line x1="70" y1="84" x2="130" y2="84" stroke={accent} strokeWidth={5} />
        </g>
      );
    case "hoodie":
      return (
        <g>
          <path d="M100 26 Q84 26 82 44 L60 56 L48 76 L60 84 L68 76 L68 154 L132 154 L132 76 L140 84 L152 76 L140 56 L118 44 Q116 26 100 26 Z" {...p} />
          <path d="M84 118 L116 118 L110 146 L90 146 Z" fill="none" stroke={accent} strokeWidth={3} />
        </g>
      );
    case "polo":
      return (
        <g>
          <path d="M62 52 L86 34 L94 46 L100 52 L106 46 L114 34 L138 52 L154 72 L141 86 L132 78 L134 152 L66 152 L68 78 L59 86 L46 72 Z" {...p} />
          <path d="M86 34 L94 46 L100 52 L106 46 L114 34" fill="none" stroke={accent} strokeWidth={3} />
        </g>
      );
    case "pants":
      return (
        <g>
          <path d="M68 44 L132 44 L128 160 L108 160 L100 92 L92 160 L72 160 Z" {...p} />
          <line x1="68" y1="44" x2="132" y2="44" stroke={accent} strokeWidth={5} />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M44 108 Q44 62 100 62 Q156 62 156 108 L150 112 L50 112 Z" {...p} />
          <path d="M40 112 L160 112 L148 124 L52 124 Z" {...p} />
          <circle cx="100" cy="62" r="5" fill={accent} />
        </g>
      );
    case "bag":
      return (
        <g>
          <rect x="44" y="84" width="112" height="64" rx="14" {...p} />
          <path d="M76 84 Q76 60 100 60 Q124 60 124 84" fill="none" stroke={accent} strokeWidth={5} />
          <line x1="44" y1="108" x2="156" y2="108" stroke={accent} strokeWidth={3} />
        </g>
      );
  }
}
