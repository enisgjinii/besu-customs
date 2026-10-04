import { SHOPIFY_VARIANTS_BY_PRODUCT } from "@/lib/shopify-variants";
import { PRICING_RULES } from "@/lib/pricing";
import type { GarmentType } from "./types";
import type { TypographyProfileId } from "./typography";

/**
 * Canonical customer-facing product catalog for the BESU 2D AI designer.
 *
 * The selected DesignerProduct is the single source of truth for:
 * product UI, pricing, Shopify checkout components, AI prompt context,
 * typography placement and the product preview.
 *
 * Every component handle MUST exist in SHOPIFY_VARIANTS_BY_PRODUCT.
 * Bundle (kit) products resolve to one checkout line item per component,
 * never to a magic set handle that has no Shopify variants.
 */

export type ProductComponentRole = "top" | "bottom" | "single";
export type ComponentSizeSource = "topSize" | "shortsSize" | "none";

export interface ProductComponent {
  role: ProductComponentRole;
  /** Real Shopify product handle. */
  handle: string;
  /** Which roster size field resolves this component's variant. */
  sizeSource: ComponentSizeSource;
  /** Human-readable component title for checkout line items. */
  title: string;
}

export type ProductKind = "top" | "bottom" | "kit" | "accessory";

export type PreviewFamily =
  | "basketball-jersey"
  | "basketball-shorts"
  | "sleeved-jersey"
  | "volleyball-long"
  | "spandex"
  | "baseball-jersey"
  | "track-tank"
  | "track-crop"
  | "hoodie"
  | "polo"
  | "pants"
  | "cap"
  | "bag";

export interface DesignerProduct {
  id: string;
  sport: string;
  category: "Uniform kit" | "Top" | "Bottom" | "Accessories";
  kind: ProductKind;
  garmentType: GarmentType;
  name: string;
  description: string;
  /** Real Shopify components. Kits list top + bottom; singles list one. */
  components: ProductComponent[];
  /**
   * Optional intentional commercial bundle price (PRICING_RULES key).
   * When set, the kit charges the bundle price instead of the component sum,
   * so customers are never double-charged for a uniform set.
   */
  bundlePriceKey?: string;
  /** Sublimated unit price (bundle price for kits, component sum otherwise). */
  price: number | null;
  /** Short visual cue for the product card. */
  accent: string;
  /** Deterministic silhouette family for the product preview. */
  previewFamily: PreviewFamily;
  /** Product-aware typography zone profile ("none" for bottoms/accessories). */
  typographyProfile: TypographyProfileId;
  /** Product-specific garment wording injected into the AI prompt. */
  aiGarmentDescription: string;
}

function componentTotal(handles: string[]) {
  return handles.reduce((sum, handle) => sum + (PRICING_RULES[handle]?.sublimated || 0), 0);
}

function priceFor(components: ProductComponent[], bundlePriceKey?: string): number | null {
  if (bundlePriceKey) {
    const bundle = PRICING_RULES[bundlePriceKey]?.sublimated;
    if (typeof bundle === "number" && bundle > 0) return bundle;
  }
  const total = componentTotal(components.map((component) => component.handle));
  return total > 0 ? total : null;
}

function define(
  product: Omit<DesignerProduct, "price"> & { price?: number | null },
): DesignerProduct {
  return {
    ...product,
    price: product.price ?? priceFor(product.components, product.bundlePriceKey),
  };
}

export const DESIGNER_PRODUCTS: DesignerProduct[] = [
  // ---------------------------------------------------------------- Basketball
  define({
    id: "basketball-uniform",
    sport: "Basketball",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Basketball Uniform",
    description: "Coordinated jersey + shorts kit for full-team sublimation.",
    components: [
      { role: "top", handle: "basketball-jersey", sizeSource: "topSize", title: "Basketball Jersey" },
      { role: "bottom", handle: "half-short", sizeSource: "shortsSize", title: "Basketball Shorts" },
    ],
    // Intentional commercial set price: the full kit costs $49, not jersey + shorts summed.
    bundlePriceKey: "basketball-jersey",
    accent: "#101820",
    previewFamily: "basketball-jersey",
    typographyProfile: "basketball",
    aiGarmentDescription:
      "sleeveless basketball jersey with coordinated basketball shorts, authentic basketball proportions",
  }),
  define({
    id: "basketball-jersey",
    sport: "Basketball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Basketball Jersey",
    description: "Sleeveless game jersey with chest team name and back number.",
    components: [
      { role: "single", handle: "basketball-jersey", sizeSource: "topSize", title: "Basketball Jersey" },
    ],
    accent: "#0033A0",
    previewFamily: "basketball-jersey",
    typographyProfile: "basketball",
    aiGarmentDescription: "sleeveless basketball game jersey, authentic basketball proportions",
  }),
  define({
    id: "basketball-shorts",
    sport: "Basketball",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Basketball Shorts",
    description: "Matching half-short bottoms with shared kit graphics.",
    components: [
      { role: "single", handle: "half-short", sizeSource: "shortsSize", title: "Basketball Shorts" },
    ],
    accent: "#D4AF37",
    previewFamily: "basketball-shorts",
    typographyProfile: "none",
    aiGarmentDescription: "basketball half-shorts with athletic basketball proportions",
  }),
  define({
    id: "basketball-shooting-shirt",
    sport: "Basketball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Shooting Shirt",
    description: "Warm-up / shooting shirt for practice and sideline looks.",
    components: [
      { role: "single", handle: "basketball-shirt-short", sizeSource: "topSize", title: "Shooting Shirt" },
    ],
    accent: "#00A3FF",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription: "short-sleeve basketball shooting shirt, athletic warm-up proportions",
  }),
  define({
    id: "basketball-shooting-shirt-long",
    sport: "Basketball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Long-Sleeve Shooting Shirt",
    description: "Long-sleeve warm-up shirt for practice and travel.",
    components: [
      { role: "single", handle: "basketball-shirt-long", sizeSource: "topSize", title: "Long-Sleeve Shooting Shirt" },
    ],
    accent: "#0EA5E9",
    previewFamily: "volleyball-long",
    typographyProfile: "sleeved",
    aiGarmentDescription: "long-sleeve basketball shooting shirt, athletic warm-up proportions",
  }),
  define({
    id: "basketball-shooting-hoodie",
    sport: "Basketball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Shooting Hoodie",
    description: "Hooded warm-up top for shootaround and sideline.",
    components: [
      { role: "single", handle: "basketball-shirt-hoodie", sizeSource: "topSize", title: "Shooting Hoodie" },
    ],
    accent: "#475569",
    previewFamily: "hoodie",
    typographyProfile: "hoodie",
    aiGarmentDescription: "basketball warm-up hoodie with hood and kangaroo pocket, athletic proportions",
  }),
  define({
    id: "basketball-shooting-top-long",
    sport: "Basketball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Long-Sleeve Shooting Top",
    description: "Fitted long-sleeve shooting top for guards and warm-ups.",
    components: [
      { role: "single", handle: "basketball-top-long", sizeSource: "topSize", title: "Long-Sleeve Shooting Top" },
    ],
    accent: "#1E3A8A",
    previewFamily: "volleyball-long",
    typographyProfile: "sleeved",
    aiGarmentDescription: "fitted long-sleeve basketball shooting top, athletic proportions",
  }),
  // ---------------------------------------------------------------- Volleyball
  define({
    id: "volleyball-uniform",
    sport: "Volleyball",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Volleyball Uniform",
    description: "Short-sleeve top and spandex bottoms for court play.",
    components: [
      { role: "top", handle: "volleyball-short", sizeSource: "topSize", title: "Volleyball Jersey" },
      { role: "bottom", handle: "volleyball-spandex", sizeSource: "shortsSize", title: "Volleyball Spandex" },
    ],
    bundlePriceKey: "volleyball-jersey-shorts",
    accent: "#C8102E",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription:
      "short-sleeve volleyball jersey with matching volleyball spandex shorts, athletic volleyball proportions",
  }),
  define({
    id: "volleyball-jersey",
    sport: "Volleyball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Volleyball Jersey",
    description: "Short-sleeve volleyball jersey for school and club teams.",
    components: [
      { role: "single", handle: "volleyball-short", sizeSource: "topSize", title: "Volleyball Jersey" },
    ],
    accent: "#E11D8F",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription: "short-sleeve volleyball jersey, athletic volleyball proportions",
  }),
  define({
    id: "volleyball-jersey-long",
    sport: "Volleyball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Volleyball Long Sleeve",
    description: "Long-sleeve volleyball jersey for libero and cool gyms.",
    components: [
      { role: "single", handle: "volleyball-long", sizeSource: "topSize", title: "Volleyball Long Sleeve" },
    ],
    accent: "#9D174D",
    previewFamily: "volleyball-long",
    typographyProfile: "sleeved",
    aiGarmentDescription: "long-sleeve volleyball jersey, athletic volleyball proportions",
  }),
  define({
    id: "volleyball-spandex",
    sport: "Volleyball",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Volleyball Spandex",
    description: "Classic spandex shorts for court play and practice.",
    components: [
      { role: "single", handle: "volleyball-spandex", sizeSource: "shortsSize", title: "Volleyball Spandex" },
    ],
    accent: "#7C2D12",
    previewFamily: "spandex",
    typographyProfile: "none",
    aiGarmentDescription: "volleyball spandex shorts, fitted athletic proportions",
  }),
  define({
    id: "volleyball-spandex-4",
    sport: "Volleyball",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Volleyball Spandex 4\"",
    description: "4-inch inseam spandex for full coverage and comfort.",
    components: [
      { role: "single", handle: "volleyball-spandex-4", sizeSource: "shortsSize", title: "Volleyball Spandex 4 inch" },
    ],
    accent: "#A21CAF",
    previewFamily: "spandex",
    typographyProfile: "none",
    aiGarmentDescription: "volleyball spandex shorts with a 4-inch inseam, fitted athletic proportions",
  }),
  define({
    id: "volleyball-spandex-alt",
    sport: "Volleyball",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Volleyball Spandex Alt",
    description: "Alternate spandex cut for a second look or practice set.",
    components: [
      { role: "single", handle: "volleyball-spandex-alt", sizeSource: "shortsSize", title: "Volleyball Spandex Alt" },
    ],
    accent: "#6D28D9",
    previewFamily: "spandex",
    typographyProfile: "none",
    aiGarmentDescription: "alternate-cut volleyball spandex shorts, fitted athletic proportions",
  }),
  // --------------------------------------------------------------------- Soccer
  define({
    id: "soccer-uniform",
    sport: "Soccer",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Soccer Uniform",
    description: "V-neck jersey and shorts as a coordinated set.",
    components: [
      { role: "top", handle: "soccer-vneck", sizeSource: "topSize", title: "Soccer Jersey" },
      { role: "bottom", handle: "standard-bottom", sizeSource: "shortsSize", title: "Soccer Shorts" },
    ],
    bundlePriceKey: "soccer-jersey-shorts",
    accent: "#006341",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription:
      "short-sleeve soccer v-neck jersey with matching soccer shorts, authentic soccer proportions",
  }),
  define({
    id: "soccer-jersey",
    sport: "Soccer",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Soccer Jersey",
    description: "V-neck soccer jersey with team crest zone and number.",
    components: [
      { role: "single", handle: "soccer-vneck", sizeSource: "topSize", title: "Soccer Jersey" },
    ],
    accent: "#0D9488",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription: "short-sleeve soccer v-neck jersey, authentic soccer proportions",
  }),
  define({
    id: "soccer-jersey-crew",
    sport: "Soccer",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Soccer Crew Jersey",
    description: "Crew-neck soccer jersey for clubs and schools.",
    components: [
      { role: "single", handle: "soccer-crew", sizeSource: "topSize", title: "Soccer Crew Jersey" },
    ],
    accent: "#047857",
    previewFamily: "sleeved-jersey",
    typographyProfile: "sleeved",
    aiGarmentDescription: "short-sleeve soccer crew-neck jersey, authentic soccer proportions",
  }),
  define({
    id: "soccer-shorts",
    sport: "Soccer",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Soccer Shorts",
    description: "Standard match shorts with shared kit graphics.",
    components: [
      { role: "single", handle: "standard-bottom", sizeSource: "shortsSize", title: "Soccer Shorts" },
    ],
    accent: "#065F46",
    previewFamily: "basketball-shorts",
    typographyProfile: "none",
    aiGarmentDescription: "soccer match shorts, athletic soccer proportions",
  }),
  // -------------------------------------------------------------------- Baseball
  define({
    id: "baseball-jersey",
    sport: "Baseball",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Baseball Jersey",
    description: "Button-front baseball jersey with front team name overlay.",
    components: [
      { role: "single", handle: "baseball-jersey", sizeSource: "topSize", title: "Baseball Jersey" },
    ],
    accent: "#FF6A00",
    previewFamily: "baseball-jersey",
    typographyProfile: "baseball",
    aiGarmentDescription: "button-front baseball jersey with classic baseball proportions",
  }),
  define({
    id: "baseball-uniform",
    sport: "Baseball",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Baseball Uniform",
    description: "Button-front jersey + pants set for full baseball programs.",
    components: [
      { role: "top", handle: "baseball-jersey", sizeSource: "topSize", title: "Baseball Jersey" },
      // No dedicated baseball-pants Shopify product exists; long-pants is the
      // real orderable bottom paired with the baseball jersey for full sets.
      { role: "bottom", handle: "long-pants", sizeSource: "shortsSize", title: "Baseball Pants" },
    ],
    bundlePriceKey: "baseball-jersey-pants",
    accent: "#C45C26",
    previewFamily: "baseball-jersey",
    typographyProfile: "baseball",
    aiGarmentDescription:
      "button-front baseball jersey with matching baseball pants, classic baseball proportions",
  }),
  define({
    id: "baseball-cap",
    sport: "Baseball",
    category: "Accessories",
    kind: "accessory",
    garmentType: "accessory",
    name: "Baseball Cap",
    description: "Custom team cap with embroidered-style front mark.",
    components: [
      { role: "single", handle: "baseball-caps", sizeSource: "none", title: "Baseball Cap" },
    ],
    accent: "#78350F",
    previewFamily: "cap",
    typographyProfile: "none",
    aiGarmentDescription: "fitted baseball cap with front panel branding area",
  }),
  // --------------------------------------------------------------- Flag football
  define({
    id: "flag-football-uniform",
    sport: "Flag Football",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Flag Football Kit",
    description: "Hooded top and bottoms for flag football programs.",
    components: [
      { role: "top", handle: "flag-football-hoodie", sizeSource: "topSize", title: "Flag Football Top" },
      { role: "bottom", handle: "standard-bottom", sizeSource: "shortsSize", title: "Flag Football Shorts" },
    ],
    bundlePriceKey: "flag-football-jersey-shorts",
    accent: "#6A1B9A",
    previewFamily: "hoodie",
    typographyProfile: "hoodie",
    aiGarmentDescription:
      "flag football hooded jersey top with matching athletic shorts, athletic flag football proportions",
  }),
  define({
    id: "flag-football-top",
    sport: "Flag Football",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Flag Football Top",
    description: "Hooded flag football top for league and tournament play.",
    components: [
      { role: "single", handle: "flag-football-hoodie", sizeSource: "topSize", title: "Flag Football Top" },
    ],
    accent: "#7E22CE",
    previewFamily: "hoodie",
    typographyProfile: "hoodie",
    aiGarmentDescription: "flag football hooded jersey top, athletic proportions",
  }),
  // ---------------------------------------------------------------------- Track
  define({
    id: "track-tank",
    sport: "Track",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Track Tank",
    description: "Lightweight track tank for meets and training.",
    components: [
      { role: "single", handle: "track-tank", sizeSource: "topSize", title: "Track Tank" },
    ],
    accent: "#5B8C5A",
    previewFamily: "track-tank",
    typographyProfile: "track",
    aiGarmentDescription: "track and field racing tank top, athletic racing proportions",
  }),
  define({
    id: "track-short-sleeve",
    sport: "Track",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Track Short Sleeve",
    description: "Short-sleeve race top for training and meets.",
    components: [
      { role: "single", handle: "track-short-sleeve", sizeSource: "topSize", title: "Track Short Sleeve" },
    ],
    accent: "#0F766E",
    previewFamily: "sleeved-jersey",
    typographyProfile: "track",
    aiGarmentDescription: "track and field short-sleeve race top, athletic racing proportions",
  }),
  define({
    id: "track-crop",
    sport: "Track",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Track Crop",
    description: "Cropped race top for sprinters and jumpers.",
    components: [
      { role: "single", handle: "track-crop", sizeSource: "topSize", title: "Track Crop" },
    ],
    accent: "#BE185D",
    previewFamily: "track-crop",
    typographyProfile: "track",
    aiGarmentDescription: "track and field cropped race top, athletic racing proportions",
  }),
  define({
    id: "track-compression",
    sport: "Track",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Track Compression",
    description: "Fitted compression top for training and race day.",
    components: [
      { role: "single", handle: "track-compression", sizeSource: "topSize", title: "Track Compression" },
    ],
    accent: "#334155",
    previewFamily: "volleyball-long",
    typographyProfile: "track",
    aiGarmentDescription: "fitted track compression long-sleeve top, athletic racing proportions",
  }),
  define({
    id: "track-mid-shorts",
    sport: "Track",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Track Mid Shorts",
    description: "Mid-length race shorts for track and field.",
    components: [
      { role: "single", handle: "track-mid-shorts", sizeSource: "shortsSize", title: "Track Mid Shorts" },
    ],
    accent: "#2F6B4F",
    previewFamily: "basketball-shorts",
    typographyProfile: "none",
    aiGarmentDescription: "track mid-length race shorts, athletic racing proportions",
  }),
  define({
    id: "track-split-shorts",
    sport: "Track",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Track Split Shorts",
    description: "Split-leg race shorts for distance runners.",
    components: [
      { role: "single", handle: "track-split-shorts", sizeSource: "shortsSize", title: "Track Split Shorts" },
    ],
    accent: "#4D7C0F",
    previewFamily: "spandex",
    typographyProfile: "none",
    aiGarmentDescription: "track split-leg race shorts, athletic racing proportions",
  }),
  define({
    id: "track-uniform",
    sport: "Track",
    category: "Uniform kit",
    kind: "kit",
    garmentType: "uniform",
    name: "Track Kit",
    description: "Tank + mid shorts for track and field programs.",
    components: [
      { role: "top", handle: "track-tank", sizeSource: "topSize", title: "Track Tank" },
      { role: "bottom", handle: "track-mid-shorts", sizeSource: "shortsSize", title: "Track Mid Shorts" },
    ],
    // No intentional bundle price exists for the track set: the kit is the
    // component sum ($35 + $35 = $70), matching the previous commercial rule.
    accent: "#166534",
    previewFamily: "track-tank",
    typographyProfile: "track",
    aiGarmentDescription:
      "track and field racing tank top with matching mid-length race shorts, athletic racing proportions",
  }),
  // ------------------------------------------------------------------- Training
  define({
    id: "team-hoodie",
    sport: "Training",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Team Hoodie",
    description: "Custom team hoodie for travel and warm-ups.",
    components: [
      { role: "single", handle: "hoodie", sizeSource: "topSize", title: "Team Hoodie" },
    ],
    accent: "#334155",
    previewFamily: "hoodie",
    typographyProfile: "hoodie",
    aiGarmentDescription: "team hoodie with hood and kangaroo pocket, clean teamwear construction",
  }),
  define({
    id: "team-polo",
    sport: "Training",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Team Polo",
    description: "Short-sleeve polo for coaches and staff kits.",
    components: [
      { role: "single", handle: "polo-short", sizeSource: "topSize", title: "Team Polo" },
    ],
    accent: "#1D4ED8",
    previewFamily: "polo",
    typographyProfile: "polo",
    aiGarmentDescription: "short-sleeve team polo shirt with collar, clean teamwear construction",
  }),
  define({
    id: "team-polo-long",
    sport: "Training",
    category: "Top",
    kind: "top",
    garmentType: "jersey",
    name: "Long-Sleeve Polo",
    description: "Long-sleeve polo for coaches and staff.",
    components: [
      { role: "single", handle: "polo-long", sizeSource: "topSize", title: "Long-Sleeve Polo" },
    ],
    accent: "#1E40AF",
    previewFamily: "polo",
    typographyProfile: "polo",
    aiGarmentDescription: "long-sleeve team polo shirt with collar, clean teamwear construction",
  }),
  define({
    id: "training-pants",
    sport: "Training",
    category: "Bottom",
    kind: "bottom",
    garmentType: "shorts",
    name: "Training Pants",
    description: "Full-length training pants for travel and warm-ups.",
    components: [
      { role: "single", handle: "long-pants", sizeSource: "shortsSize", title: "Training Pants" },
    ],
    accent: "#0F172A",
    previewFamily: "pants",
    typographyProfile: "none",
    aiGarmentDescription: "full-length athletic training pants, clean teamwear construction",
  }),
  // ---------------------------------------------------------------- Accessories
  define({
    id: "team-backpack",
    sport: "Accessories",
    category: "Accessories",
    kind: "accessory",
    garmentType: "accessory",
    name: "Team Backpack",
    description: "Custom team backpack for gear and travel.",
    components: [
      { role: "single", handle: "backpack", sizeSource: "none", title: "Team Backpack" },
    ],
    accent: "#57534E",
    previewFamily: "bag",
    typographyProfile: "none",
    aiGarmentDescription: "team backpack with front panel branding area, clean product presentation",
  }),
  define({
    id: "team-duffle",
    sport: "Accessories",
    category: "Accessories",
    kind: "accessory",
    garmentType: "accessory",
    name: "Team Duffle Bag",
    description: "Custom duffle bag for full-kit travel days.",
    components: [
      { role: "single", handle: "duffle-bag", sizeSource: "none", title: "Team Duffle Bag" },
    ],
    accent: "#44403C",
    previewFamily: "bag",
    typographyProfile: "none",
    aiGarmentDescription: "team duffle bag with side panel branding area, clean product presentation",
  }),
];

/** Fail fast on invalid canonical commerce configuration. */
export function validateDesignerCatalog(products: readonly DesignerProduct[] = DESIGNER_PRODUCTS) {
  const ids = new Set<string>();
  for (const product of products) {
    if (ids.has(product.id) || !product.id || !product.name || !product.sport || !product.aiGarmentDescription || !product.previewFamily) {
      throw new Error(`Invalid designer product: ${product.id}`);
    }
    ids.add(product.id);
    if (!product.components.length || (product.kind === "kit" && product.components.length < 2)) throw new Error(`Missing components: ${product.id}`);
    if (product.price === null || !Number.isFinite(product.price) || product.price <= 0) throw new Error(`Invalid price: ${product.id}`);
    for (const component of product.components) {
      const variants = SHOPIFY_VARIANTS_BY_PRODUCT[component.handle];
      if (!variants || !Object.values(variants).every((id) => Number.isSafeInteger(id) && id > 0)) throw new Error(`Invalid variants: ${component.handle}`);
    }
  }
}
validateDesignerCatalog();

export function getDesignerProduct(id: string): DesignerProduct | undefined {
  return DESIGNER_PRODUCTS.find((product) => product.id === id);
}

export function formatProductPrice(price: number | null): string {
  if (price == null || !Number.isFinite(price) || price <= 0) return "Quote on request";
  return `From $${price.toFixed(0)}`;
}

export function groupDesignerProductsBySport() {
  const groups = new Map<string, DesignerProduct[]>();
  for (const product of DESIGNER_PRODUCTS) {
    const list = groups.get(product.sport) || [];
    list.push(product);
    groups.set(product.sport, list);
  }
  return [...groups.entries()];
}

/**
 * Regression key for the "images don't change when I click them" complaint.
 * Products in different garment families must never share a preview key.
 */
export function previewKeyForProduct(product: Pick<DesignerProduct, "id" | "previewFamily">) {
  return `${product.previewFamily}:${product.id}`;
}
