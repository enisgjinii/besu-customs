import type { NormalizedBounds } from "./templates";
import type { GarmentView } from "./types";

export interface FitTextOptions {
  minSize?: number;
  maxSize?: number;
  /** Average glyph width as a fraction of font size. */
  charWidthRatio?: number;
  /** Height usage of the bound box. */
  heightRatio?: number;
}

/**
 * Deterministic font-size that fits `text` inside absolute (or normalized-scaled) bounds.
 * Used for team name (front) and player name/number (back) — never rely on AI for typography.
 */
export function fitTextToBounds(
  text: string,
  bounds: { width: number; height: number },
  options: FitTextOptions = {},
): number {
  const {
    minSize = 14,
    maxSize = 160,
    charWidthRatio = 0.62,
    heightRatio = 0.82,
  } = options;
  const trimmed = text.trim() || " ";
  const byWidth = bounds.width / Math.max(trimmed.length * charWidthRatio, 1);
  const byHeight = bounds.height * heightRatio;
  return Math.max(minSize, Math.min(maxSize, Math.min(byWidth, byHeight)));
}

export function fitTextToNormalizedBounds(
  text: string,
  bounds: NormalizedBounds,
  viewBoxWidth: number,
  viewBoxHeight: number,
  options?: FitTextOptions,
): number {
  return fitTextToBounds(
    text,
    {
      width: bounds.width * viewBoxWidth,
      height: bounds.height * viewBoxHeight,
    },
    options,
  );
}

export type TypographyRole = "teamName" | "playerName" | "number";

/**
 * Front/back placement rules:
 * - teamName → FRONT ONLY
 * - playerName + number → BACK ONLY
 */
export function allowedTypographyRoles(view: GarmentView): TypographyRole[] {
  if (view === "front") return ["teamName"];
  return ["playerName", "number"];
}

export function shouldRenderTeamName(view: GarmentView): boolean {
  return view === "front";
}

export function shouldRenderPlayerTypography(view: GarmentView): boolean {
  return view === "back";
}

/**
 * Preserve the customer-entered spelling/case exactly. Only invisible control characters are
 * removed so SVG/XML cannot be corrupted. We intentionally do not uppercase, transliterate or
 * replace punctuation here — the app, not the image model, owns the final customer wording.
 */
export function normalizeExactOverlayText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

/** Kept for older call sites; new deterministic overlays should prefer normalizeExactOverlayText. */
export function sanitizeOverlayText(value: string, maxLength: number): string {
  return normalizeExactOverlayText(value, maxLength);
}

export const AI_MASTER_BOARD = {
  width: 1536,
  height: 1024,
  viewWidth: 768,
} as const;

export type TypographySpace = "view" | "board";

export type TypographyProfileId =
  | "basketball"
  | "sleeved"
  | "baseball"
  | "hoodie"
  | "polo"
  | "track"
  | "none";

export interface TypographyBoundsBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ArtworkTypographyBounds = Partial<Record<TypographyRole, TypographyBoundsBox>>;

/** Fit basketball lettering to the visible torso on a neutral studio master.
 * Model boards can shift the garment within each half. Sample several chest
 * rows against their background edges; fall back to canonical zones if uncertain.
 */
export function measureArtworkTypographyBounds(rgba: Uint8ClampedArray, width: number, height: number): ArtworkTypographyBounds {
  if (width !== AI_MASTER_BOARD.width || height !== AI_MASTER_BOARD.height || rgba.length !== width * height * 4) return {};
  const result: ArtworkTypographyBounds = {};
  for (const role of ["teamName", "playerName", "number"] as const) {
    const base = DEFAULT_BOUNDS[role];
    const offset = role === "teamName" ? 0 : AI_MASTER_BOARD.viewWidth;
    const lefts: number[] = [], rights: number[] = [];
    const middleY = Math.round(base.y + base.height / 2);
    for (let y = middleY - 12; y <= middleY + 12; y += 3) {
      const a = (y * width + offset + 8) * 4;
      const b = (y * width + offset + 759) * 4;
      const red = (rgba[a] + rgba[b]) / 2;
      const green = (rgba[a+1] + rgba[b+1]) / 2;
      const blue = (rgba[a+2] + rgba[b+2]) / 2;
      let left = -1, right = -1;
      for (let x = 64; x < 704; x++) {
        const at = (y * width + offset + x) * 4;
        const difference = Math.max(Math.abs(rgba[at] - red), Math.abs(rgba[at+1] - green), Math.abs(rgba[at+2] - blue));
        if (rgba[at+3] > 200 && difference > 50) { if (left < 0) left = x; right = x; }
      }
      if (right - left >= 140 && right - left <= 500) { lefts.push(left); rights.push(right); }
    }
    if (lefts.length < 5) continue;
    lefts.sort((a,b) => a-b); rights.sort((a,b) => a-b);
    const left = lefts[Math.floor(lefts.length / 2)], right = rights[Math.floor(rights.length / 2)];
    const center = (left + right) / 2;
    const safeWidth = Math.min(right - left - 36, 330);
    result[role] = { ...base, x: center - safeWidth / 2, width: safeWidth };
  }
  return result;
}

export interface TypographyProfile {
  id: TypographyProfileId;
  /** Front chest zone for the exact team name. Absent for bottoms/accessories. */
  teamName?: TypographyBoundsBox;
  /** Back zones for roster typography. Absent for bottoms/accessories. */
  playerName?: TypographyBoundsBox;
  number?: TypographyBoundsBox;
}

const DEFAULT_BOUNDS: Record<TypographyRole, TypographyBoundsBox> = {
  // These coordinates match the fixed front-left/back-right composition required in the AI prompt.
  // Live GPT Image 2 boards place the basketball torso around x=250..515.
  // Keep lettering inside that garment, rather than fitting the wider board.
  teamName: { x: 264, y: 292, width: 240, height: 86 },
  playerName: { x: 264, y: 276, width: 240, height: 70 },
  number: { x: 264, y: 360, width: 240, height: 205 },
};

/**
 * Product/template-aware typography zones in master-board view space (768x1024
 * per half). Every top family keeps the team name inside its own chest zone so
 * long names scale down gracefully instead of floating off the garment.
 * Bottoms and accessories use the "none" profile: no customer text is rendered.
 */
export const TYPOGRAPHY_PROFILES: Record<TypographyProfileId, TypographyProfile> = {
  basketball: {
    id: "basketball",
    teamName: { ...DEFAULT_BOUNDS.teamName },
    playerName: { ...DEFAULT_BOUNDS.playerName },
    number: { ...DEFAULT_BOUNDS.number },
  },
  sleeved: {
    id: "sleeved",
    // Sleeved cuts (soccer, volleyball, shooting shirts) sit the chest graphic
    // slightly lower and wider than a sleeveless basketball jersey.
    teamName: { x: 184, y: 302, width: 400, height: 80 },
    playerName: { x: 184, y: 282, width: 400, height: 68 },
    number: { x: 238, y: 366, width: 292, height: 196 },
  },
  baseball: {
    id: "baseball",
    // Button-front placket runs down the center: keep the wordmark narrower so
    // it never collides with the button line.
    teamName: { x: 214, y: 308, width: 340, height: 72 },
    playerName: { x: 194, y: 276, width: 380, height: 70 },
    number: { x: 238, y: 360, width: 292, height: 205 },
  },
  hoodie: {
    id: "hoodie",
    // Hood + pocket push the usable chest zone down; numbers sit above the pocket.
    teamName: { x: 184, y: 330, width: 400, height: 88 },
    playerName: { x: 184, y: 300, width: 400, height: 66 },
    number: { x: 244, y: 388, width: 280, height: 170 },
  },
  polo: {
    id: "polo",
    // Polos carry a smaller chest mark under the collar, never a full wordmark band.
    teamName: { x: 214, y: 282, width: 340, height: 60 },
    playerName: { x: 194, y: 276, width: 380, height: 64 },
    number: { x: 244, y: 366, width: 280, height: 180 },
  },
  track: {
    id: "track",
    // Narrow racing cuts (tank, crop) need a tighter chest zone.
    teamName: { x: 204, y: 296, width: 360, height: 70 },
    playerName: { x: 204, y: 280, width: 360, height: 64 },
    number: { x: 244, y: 362, width: 280, height: 190 },
  },
  none: { id: "none" },
};

export function getTypographyProfile(id: TypographyProfileId | undefined): TypographyProfile {
  if (!id) return TYPOGRAPHY_PROFILES.basketball;
  return TYPOGRAPHY_PROFILES[id] || TYPOGRAPHY_PROFILES.basketball;
}

const LOCAL_TYPOGRAPHY_BOUNDS: Record<TypographyRole, { x: number; y: number; width: number; height: number }> = {
  teamName: { ...DEFAULT_BOUNDS.teamName },
  playerName: { ...DEFAULT_BOUNDS.playerName },
  number: { ...DEFAULT_BOUNDS.number },
};

export function getTypographyBounds(
  role: TypographyRole,
  space: TypographySpace = "view",
  profileId?: TypographyProfileId,
) {
  const profile = profileId ? TYPOGRAPHY_PROFILES[profileId] : undefined;
  const base = profile?.[role] || LOCAL_TYPOGRAPHY_BOUNDS[role];
  const backRole = role === "playerName" || role === "number";
  const offsetX = space === "board" && backRole ? AI_MASTER_BOARD.viewWidth : 0;
  return { ...base, x: base.x + offsetX };
}

export function getTypographyPlacement(
  role: TypographyRole,
  value: string,
  space: TypographySpace = "view",
  profileId?: TypographyProfileId,
  artworkBounds?: ArtworkTypographyBounds,
) {
  const maxLength = role === "number" ? 3 : role === "playerName" ? 18 : 60;
  const text = normalizeExactOverlayText(value, maxLength);
  const measured = artworkBounds?.[role];
  const bounds = measured ? { ...measured, x: measured.x + (space === "board" && role !== "teamName" ? AI_MASTER_BOARD.viewWidth : 0) } : getTypographyBounds(role, space, profileId);
  const fontSize = fitTextToBounds(text || " ", bounds, {
    minSize: role === "number" ? 44 : 18,
    maxSize: role === "number" ? 150 : role === "teamName" ? 60 : 46,
    charWidthRatio: role === "number" ? 0.56 : 0.6,
    heightRatio: role === "number" ? 0.78 : 0.72,
  });
  return {
    text,
    bounds,
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
    fontSize,
  };
}
