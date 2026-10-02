import { createLoader } from "./lib/ts-loader.mjs";

const load = createLoader({ stubs: {} });
const checkout = load("lib/designer/shopify-service.ts");

const state = {
  designId: "design-123",
  garmentType: "uniform",
  sport: "Basketball",
  style: "aggressive",
  teamName: "BESU ELITE",
  colors: { primary: "#101820", secondary: "#D4AF37", accent: "#FFFFFF" },
  artwork: {
    front: "https://app.example.com/api/designer/asset/2026-09-01/front.png",
    back: "https://app.example.com/api/designer/asset/2026-09-01/back.png",
  },
  roster: [
    { name: "Jordan", number: "23", topSize: "M", shortsSize: "L", quantity: 1 },
    { name: "Bryant", number: "24", topSize: "XL", shortsSize: "XL", quantity: 2 },
  ],
  customer: { name: "Enis Gjini", email: "enis@example.com", phone: "+1 555 555 1212", notes: "Demo order" },
};

const errors = checkout.validateCheckout(state);
if (errors.length) throw new Error(`Expected a valid checkout state: ${errors.join(" | ")}`);

const payload = checkout.buildDesignerCheckoutPayload(state);
const message = { type: "besu:checkout", payload };
const serialized = JSON.stringify(message);

if (message.type !== "besu:checkout") throw new Error("Wrong checkout message type.");
if (payload.items.length !== 2) throw new Error("Expected one Shopify line item per roster row.");
if (!payload.items.every((item) => Number.isInteger(item.variant_id))) throw new Error("Expected every roster row to resolve to a Shopify variant ID.");
if (payload.context.totalQuantity !== 3) throw new Error("Wrong total quantity.");
if (payload.items[1].quantity !== 2) throw new Error("Second player quantity was not preserved.");
if (payload.items[1].properties["Shorts size"] !== "XL") throw new Error("Roster size metadata was not preserved.");
if (!payload.items.every((item) => item.properties["Front artwork URL"] === state.artwork.front)) throw new Error("Artwork URL references are missing.");
if (/base64|data:image/i.test(serialized)) throw new Error("Checkout payload must not contain base64 image data.");

const invalidSizeState = {
  ...state,
  roster: [{ ...state.roster[0], topSize: "4XL" }],
};
if (!checkout.validateCheckout(invalidSizeState).some((error) => /Shopify variant|not currently available/.test(error))) {
  throw new Error("Unmapped Shopify sizes must block checkout.");
}

// Selected-catalog-product path: a volleyball spandex product must resolve to
// its own handle, and a basketball uniform kit must emit top+bottom items.
const kitState = {
  ...state,
  productId: "basketball-uniform",
  roster: [{ name: "Bryant", number: "24", topSize: "M", shortsSize: "L", quantity: 1 }],
};
const kitErrors = checkout.validateCheckout(kitState);
if (kitErrors.length) throw new Error(`Expected a valid kit checkout state: ${kitErrors.join(" | ")}`);
const kitPayload = checkout.buildDesignerCheckoutPayload(kitState);
if (kitPayload.items.length !== 2) throw new Error("Expected one line item per kit component.");
const kitHandles = kitPayload.items.map((item) => item.productHandle).sort();
if (kitHandles[0] !== "basketball-jersey" || kitHandles[1] !== "half-short") {
  throw new Error(`Kit resolved to wrong handles: ${kitHandles.join(", ")}`);
}
const spandexCommerce = checkout.resolveCommerce({ productId: "volleyball-spandex", sport: "Volleyball", garmentType: "shorts" });
if (spandexCommerce.components[0].handle !== "volleyball-spandex") {
  throw new Error("Volleyball spandex did not resolve to its own Shopify product.");
}

console.log(JSON.stringify({
  type: message.type,
  itemCount: payload.items.length,
  variantIds: payload.items.map((item) => item.variant_id),
  totalQuantity: payload.context.totalQuantity,
  hasExternalArtworkReferences: payload.items.every((item) => /^https:\/\//.test(item.properties["Front artwork URL"])),
  hasBase64ImagePayload: /base64|data:image/i.test(serialized),
  unmappedSizeBlocksCheckout: true,
  kitComponentsResolve: true,
}, null, 2));
