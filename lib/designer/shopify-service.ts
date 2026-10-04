import type { DesignerState, RosterPlayer } from "./types";
import { getDesignerProduct, type DesignerProduct, type ProductComponent } from "./products";
import { resolveShopifyVariantId, SHOPIFY_VARIANTS_BY_PRODUCT } from "../shopify-variants";

export const DESIGNER_SIZES = ["YS", "YM", "YL", "XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export type DesignerSize = (typeof DESIGNER_SIZES)[number];
const emailPattern = /^\S+@\S+\.\S+$/;
const phonePattern = /^[+()\-\s0-9]{7,24}$/;

const SIZE_LABELS: Record<DesignerSize, string> = {
  YS: "Youth Small",
  YM: "Youth Medium",
  YL: "Youth Large",
  XS: "Adult X-Small",
  S: "Adult Small",
  M: "Adult Medium",
  L: "Adult Large",
  XL: "Adult X-Large",
  "2XL": "Adult 2XL",
  "3XL": "Adult 3XL",
};

/**
 * Handles whose Shopify product has a single "Default Title" variant.
 * Any designer size resolves to that variant; no size choice is required.
 */
const DEFAULT_TITLE_HANDLES = new Set(["backpack", "duffle-bag", "baseball-caps"]);

/**
 * track-crop uses its own size scale (no Youth/Adult prefix, no 3XL).
 * Youth codes map onto the closest misses-free equivalent; 3XL has no
 * equivalent and must block checkout with a useful message.
 */
const TRACK_CROP_SIZE_ALIASES: Record<DesignerSize, string | null> = {
  YS: "X-Small",
  YM: "Small",
  YL: "Medium",
  XS: "X-Small",
  S: "Small",
  M: "Medium",
  L: "Large",
  XL: "X-Large",
  "2XL": "2XL",
  "3XL": null,
};

function isDesignerSize(value: string): value is DesignerSize {
  return DESIGNER_SIZES.includes(value as DesignerSize);
}

function sizeLabel(value: string) {
  return isDesignerSize(value) ? SIZE_LABELS[value] : value;
}

/**
 * Translate a designer size code into the exact Shopify option label for a
 * given component handle, or null when the combination cannot be fulfilled.
 */
export function shopifySizeLabelForHandle(handle: string, designerSize: string): string | null {
  if (DEFAULT_TITLE_HANDLES.has(handle)) return "Default Title";
  if (!isDesignerSize(designerSize)) return null;
  if (handle === "track-crop") return TRACK_CROP_SIZE_ALIASES[designerSize];
  return SIZE_LABELS[designerSize];
}

/** Resolve a real Shopify variant ID for one component + one designer size. */
export function resolveComponentVariantId(handle: string, designerSize: string): number | undefined {
  const label = shopifySizeLabelForHandle(handle, designerSize);
  if (!label) return undefined;
  return resolveShopifyVariantId(handle, label);
}

/** Designer size codes that can actually be ordered for a component handle. */
export function availableSizesForHandle(handle: string): DesignerSize[] {
  if (DEFAULT_TITLE_HANDLES.has(handle)) return [...DESIGNER_SIZES];
  return DESIGNER_SIZES.filter((size) => shopifySizeLabelForHandle(handle, size) !== null);
}

/** Every component handle referenced by the catalog must have variant data. */
export function missingShopifyHandles(product: DesignerProduct): string[] {
  return product.components
    .map((component) => component.handle)
    .filter((handle) => !SHOPIFY_VARIANTS_BY_PRODUCT[handle]);
}

// ---------------------------------------------------------------------------
// Canonical product resolution.
// The selected DesignerProduct is the single source of commerce truth.
// The legacy sport+garmentType table below exists ONLY for designer states
// that predate the canonical catalog (no resolvable productId).
// ---------------------------------------------------------------------------

const LEGACY_SPORT_PRODUCT: Record<string, { jersey: string; shorts: string; uniform: string; accessory: string; title: string }> = {
  Basketball: { jersey: "basketball-jersey", shorts: "half-short", uniform: "basketball-jersey", accessory: "backpack", title: "Basketball Custom Uniform" },
  Soccer: { jersey: "soccer-vneck", shorts: "standard-bottom", uniform: "soccer-jersey-shorts", accessory: "backpack", title: "Soccer Custom Uniform" },
  Volleyball: { jersey: "volleyball-short", shorts: "volleyball-spandex", uniform: "volleyball-jersey-shorts", accessory: "backpack", title: "Volleyball Custom Uniform" },
  Baseball: { jersey: "baseball-jersey", shorts: "long-pants", uniform: "baseball-jersey-pants", accessory: "baseball-caps", title: "Baseball Custom Uniform" },
  "Flag Football": { jersey: "flag-football-hoodie", shorts: "standard-bottom", uniform: "flag-football-jersey-shorts", accessory: "backpack", title: "Flag Football Custom Uniform" },
  Track: { jersey: "track-tank", shorts: "track-mid-shorts", uniform: "track-mid-shorts", accessory: "backpack", title: "Track Custom Kit" },
  Training: { jersey: "hoodie", shorts: "half-short", uniform: "hoodie", accessory: "backpack", title: "Training Custom Apparel" },
};

export interface ResolvedCommerceComponent extends ProductComponent {
  productTitle: string;
}

export interface CommerceResolution {
  product: DesignerProduct | undefined;
  productTitle: string;
  components: ResolvedCommerceComponent[];
  /** True when the legacy sport/garment fallback was used (no catalog product). */
  legacy: boolean;
}

function productTitleFor(product: DesignerProduct): string {
  return `${product.name} — Custom Team Order`;
}

export function resolveCommerce(state: Pick<DesignerState, "productId" | "sport" | "garmentType">): CommerceResolution {
  const product = state.productId ? getDesignerProduct(state.productId) : undefined;
  if (product) {
    const productTitle = productTitleFor(product);
    return {
      product,
      productTitle,
      components: product.components.map((component) => ({ ...component, productTitle })),
      legacy: false,
    };
  }
  if (state.productId) throw new Error("The selected product is unavailable. Choose a product again.");
  const bySport = LEGACY_SPORT_PRODUCT[state.sport] || LEGACY_SPORT_PRODUCT.Basketball;
  const garment = state.garmentType as keyof typeof bySport;
  const handle = (typeof garment === "string" && bySport[garment]) || bySport.jersey;
  const sizeSource = state.garmentType === "shorts" ? "shortsSize" : "topSize";
  return {
    product: undefined,
    productTitle: bySport.title,
    components: [{ role: "single", handle, sizeSource, title: bySport.title, productTitle: bySport.title }],
    legacy: true,
  };
}

/** Which roster size fields matter for the selected product. */
export function requiredSizeFields(state: Pick<DesignerState, "productId" | "garmentType">): Array<"topSize" | "shortsSize"> {
  const product = state.productId ? getDesignerProduct(state.productId) : undefined;
  const kind = product?.kind;
  if (kind === "accessory") return [];
  if (kind === "top") return ["topSize"];
  if (kind === "bottom" || (!product && state.garmentType === "shorts")) return ["shortsSize"];
  if (kind === "kit") return ["topSize", "shortsSize"];
  // Legacy fallback preserves the previous behavior: both sizes required.
  return ["topSize", "shortsSize"];
}

function rosterSizeFor(component: ProductComponent, player: RosterPlayer): string {
  if (component.sizeSource === "shortsSize") return player.shortsSize;
  if (component.sizeSource === "topSize") return player.topSize;
  return "OS";
}

export function validateRoster(state: DesignerState) {
  const errors: string[] = [];
  const seenNumbers = new Set<string>();
  const needsTop = requiredSizeFields(state).includes("topSize");
  const needsShorts = requiredSizeFields(state).includes("shortsSize");

  if (!state.roster.length) errors.push("Add at least one roster entry.");

  state.roster.forEach((player, index) => {
    const label = `Player ${index + 1}`;
    const number = player.number.trim();

    // Accessories carry no player identity semantics; names/numbers stay optional.
    const commerce = resolveCommerce(state);
    const isAccessory = commerce.product?.kind === "accessory";
    if (!isAccessory && !player.name.trim()) errors.push(`${label}: name is required.`);
    if (!isAccessory && !/^\d{1,3}$/.test(number)) errors.push(`${label}: number must be 1-3 digits.`);
    if (number) {
      if (seenNumbers.has(number)) errors.push(`Duplicate player number ${number}.`);
      seenNumbers.add(number);
    }
    if (!Number.isInteger(player.quantity) || player.quantity < 1 || player.quantity > 99) errors.push(`${label}: quantity must be 1-99.`);
    if (needsTop && !isDesignerSize(player.topSize)) errors.push(`${label}: choose a valid top size.`);
    if (needsShorts && !isDesignerSize(player.shortsSize)) errors.push(`${label}: choose a valid bottom size.`);
  });

  return [...new Set(errors)];
}

export function validateCheckout(state: DesignerState) {
  const errors: string[] = [];
  if (!state.designId) errors.push("Generate artwork before sending the order.");
  if (!state.artwork.front) errors.push("Generate the front artwork.");
  if (!state.artwork.back) errors.push("Generate the back artwork.");
  if (!state.teamName.trim()) errors.push("Team name is required.");
  errors.push(...validateRoster(state));
  if (!state.customer.name.trim() || !emailPattern.test(state.customer.email)) errors.push("Valid customer name and email are required.");
  if (state.customer.phone.trim() && !phonePattern.test(state.customer.phone.trim())) errors.push("Enter a valid customer phone number.");
  const commerce = resolveCommerce(state);
  state.roster.forEach((player, index) => {
    for (const component of commerce.components) {
      if (component.sizeSource === "none") continue;
      const designerSize = rosterSizeFor(component, player);
      if (resolveComponentVariantId(component.handle, designerSize) === undefined) {
        errors.push(
          `Player ${index + 1}: ${sizeLabel(designerSize)} is not currently available for ${component.title}.`,
        );
      }
    }
  });
  for (const handle of commerce.product ? missingShopifyHandles(commerce.product) : []) {
    errors.push(`The selected product component "${handle}" is not mapped to a Shopify product yet.`);
  }
  return errors;
}

export function buildDesignerCheckoutPayload(state: DesignerState) {
  const commerce = resolveCommerce(state);
  const product = commerce.product;
  const totalQuantity = state.roster.reduce((sum, player) => sum + player.quantity, 0);
  const rosterSummary = state.roster.map(p => `${p.name.trim()} #${p.number.trim()} ${p.topSize}/${p.shortsSize} x${p.quantity}`).join("; ");
  const commonProperties = {
    Source: "Besu 2D Designer",
    "_Design ID": state.designId || "",
    "Garment type": state.garmentType,
    Sport: state.sport,
    "Design style": state.style,
    "Team name": state.teamName.trim(),
    Colors: Object.values(state.colors).join(", "),
    "Front artwork URL": state.artwork.front?.startsWith("data:") ? "" : state.artwork.front || "",
    "Back artwork URL": state.artwork.back?.startsWith("data:") ? "" : state.artwork.back || "",
    "Logo URL": state.logoUrl && !state.logoUrl.startsWith("data:") ? state.logoUrl : "",
    "Product ID": state.productId || "",
    "Product components": commerce.components.map((component) => component.handle).join(" + "),
    Roster: rosterSummary,
    "Roster count": String(state.roster.length),
    "Total pieces": String(totalQuantity),
    "Customer name": state.customer.name.trim(),
    "Customer email": state.customer.email.trim(),
    "Customer phone": state.customer.phone.trim(),
    "Customer notes": state.customer.notes.trim(),
  };

  // Kits emit one line item per real Shopify component per roster row so the
  // Shopify side can fulfill top and bottom from their actual variants.
  const items = state.roster.flatMap((player, index) => {
    return commerce.components.map((component) => {
      const designerSize = rosterSizeFor(component, player);
      const selectedSize = component.sizeSource === "none" ? "Default Title" : sizeLabel(designerSize);
      const resolvedVariantId = component.sizeSource === "none"
        ? resolveShopifyVariantId(component.handle, "Default Title")
        : resolveComponentVariantId(component.handle, designerSize);
      const properties = {
        ...commonProperties,
        "Player name": player.name.trim(),
        "Player number": player.number.trim(),
        "Top size": player.topSize,
        "Shorts size": player.shortsSize,
        "Component": component.title,
        "Component handle": component.handle,
        "Roster row": String(index + 1),
      };

      return {
        ...(resolvedVariantId ? { id: resolvedVariantId } : {}),
        variant_id: resolvedVariantId,
        shopifyVariantId: resolvedVariantId,
        quantity: player.quantity,
        productId: component.handle,
        productHandle: component.handle,
        productTitle: component.title,
        title: component.title,
        shopifyProductTitle: component.title,
        size: selectedSize,
        selectedOptions: { Size: selectedSize },
        source: "Besu 2D Designer",
        properties,
        attributes: properties,
      };
    });
  });

  const firstResolved = items.find((item) => Number.isInteger(item.variant_id))?.variant_id;
  const note = [
    `Design: ${state.designId || "Draft"}`,
    `Team: ${state.teamName.trim()}`,
    `Product: ${product ? product.name : `${state.sport} ${state.garmentType}`}`,
    `Components: ${commerce.components.map((component) => component.handle).join(" + ")}`,
    `Qty: ${totalQuantity}`,
    `Customer: ${state.customer.name.trim()} <${state.customer.email.trim()}>`,
  ].join(" | ");

  return {
    checkout: true,
    replaceCart: true,
    source: "Besu 2D Designer",
    designId: state.designId,
    productId: state.productId || commerce.components[0]?.handle,
    productHandle: commerce.components.map((component) => component.handle).join("+"),
    productTitle: product ? product.name : commerce.productTitle,
    components: commerce.components.map((component) => ({
      handle: component.handle,
      title: component.title,
      role: component.role,
    })),
    variantId: firstResolved,
    variant_id: firstResolved,
    shopifyVariantId: firstResolved,
    items,
    line_items: items,
    lineItems: items,
    note,
    context: {
      garmentType: state.garmentType,
      sport: state.sport,
      productId: state.productId || "",
      teamName: state.teamName.trim(),
      totalQuantity,
      artwork: {
        front: state.artwork.front || "",
        back: state.artwork.back || "",
      },
    },
  };
}

export const CHECKOUT_MESSAGE_TYPE = "besu:checkout";
export const CHECKOUT_ACK_TYPE = "besu:checkout:ack";

/**
 * The parent theme must validate every component, await Shopify's cart response,
 * then reply { type: "besu:checkout:ack", ok: boolean } to the exact app origin.
 * A successful ACK confirms the cart operation, not payment or a completed order.
 * See docs/markdown/BESU_SHOPIFY_RECEIVER.md for the deployable receiver specification.
 */
export function sendDesignerCheckout(state: DesignerState) {
  const errors = validateCheckout(state); if (errors.length) return { ok: false, errors };
  if (typeof window === "undefined" || window.parent === window) return { ok: false, errors: ["Open the designer inside the Shopify checkout frame to submit this order."] };
  const configuredOrigin = process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN?.trim();
  let targetOrigin = "*";
  if (configuredOrigin) {
    try {
      const origin = new URL(configuredOrigin);
      if (origin.protocol !== "https:") throw new Error();
      targetOrigin = origin.origin;
    } catch {
      return { ok: false, errors: ["The Shopify parent origin must be a valid HTTPS URL."] };
    }
  } else if (process.env.NODE_ENV === "production") {
    return { ok: false, errors: ["Shopify checkout is not configured for this production environment."] };
  }
  window.parent.postMessage({ type: CHECKOUT_MESSAGE_TYPE, payload: buildDesignerCheckoutPayload(state) }, targetOrigin);
  return { ok: true, errors: [] };
}

/**
 * Wait for the Shopify receiver's acknowledgement after sendDesignerCheckout.
 * Resolves true only when a matching besu:checkout:ack arrives; resolves false
 * on timeout so the UI never reports success from postMessage() alone.
 */
export function awaitCheckoutAck(timeoutMs = 8000, send?: () => { ok: boolean; errors: string[] }): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return Promise.resolve({ ok: false, error: "Checkout acknowledgement is unavailable." });
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      window.removeEventListener("message", onMessage);
      resolve({ ok: false, error: "The Shopify store did not confirm the order. Your design is saved — please try again." });
    }, timeoutMs);
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; ok?: boolean; error?: string } | null;
      const configured = process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN?.trim();
      const expectedOrigin = configured ? new URL(configured).origin : window.location.origin;
      if (event.source !== window.parent || event.origin !== expectedOrigin) return;
      if (!data || data.type !== CHECKOUT_ACK_TYPE || typeof data.ok !== "boolean") return;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(data.ok ? { ok: true } : { ok: false, error: data.error || "The Shopify store rejected the order." });
    }
    window.addEventListener("message", onMessage);
    if (send) {
      const result = send();
      if (!result.ok) {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        resolve({ ok: false, error: result.errors[0] });
      }
    }
  });
}
