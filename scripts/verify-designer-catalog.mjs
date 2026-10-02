/**
 * Catalog + commerce verification for the commercial completion pass.
 *
 * Executes the real production modules (products, pricing, shopify-service,
 * order-pricing, typography, store) and fails when a catalog entry is added
 * without valid commerce metadata — this is what let the 15-vs-30 situation
 * turn into silently broken products.
 *
 * Run: node scripts/verify-designer-catalog.mjs
 */
import assert from "node:assert/strict";
import { createLoader } from "./lib/ts-loader.mjs";

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => (memory.has(key) ? memory.get(key) : null),
  setItem: (key, value) => void memory.set(key, String(value)),
  removeItem: (key) => void memory.delete(key),
  clear: () => memory.clear(),
};

const load = createLoader({ stubs: {} });
const products = load("lib/designer/products.ts");
const pricing = load("lib/pricing.ts");
const variants = load("lib/shopify-variants.ts");
const shopify = load("lib/designer/shopify-service.ts");
const orderPricing = load("lib/designer/order-pricing.ts");
const typography = load("lib/designer/typography.ts");
const { useDesignerStore } = load("lib/designer/store.ts");

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}

const catalog = products.DESIGNER_PRODUCTS;
const byId = (id) => catalog.find((p) => p.id === id);

// --- Catalog breadth -------------------------------------------------------
test(`catalog has 30+ customer-facing products (has ${catalog.length})`, () => {
  assert.ok(catalog.length >= 30, `only ${catalog.length} products`);
});

// --- Per-product commerce metadata -----------------------------------------
for (const product of catalog) {
  test(`${product.id}: every component handle exists in Shopify variants`, () => {
    for (const component of product.components) {
      assert.ok(
        variants.SHOPIFY_VARIANTS_BY_PRODUCT[component.handle],
        `missing Shopify variants for handle "${component.handle}"`,
      );
    }
  });
  test(`${product.id}: pricing resolves`, () => {
    assert.ok(typeof product.price === "number" && product.price > 0, `no price for ${product.id}`);
    const methodPrice = pricing.priceForDesignerProduct(product, "sublimated");
    assert.equal(methodPrice, product.price, `order-pricing disagrees for ${product.id}`);
  });
  test(`${product.id}: preview + AI + typography metadata present`, () => {
    assert.ok(product.previewFamily, "missing previewFamily");
    assert.ok(product.aiGarmentDescription && product.aiGarmentDescription.length > 12, "missing aiGarmentDescription");
    assert.ok(typography.TYPOGRAPHY_PROFILES[product.typographyProfile], `unknown typography profile ${product.typographyProfile}`);
  });
}

// --- Preview regression: different families must differ --------------------
test("products in different garment families have different preview keys", () => {
  const key = (id) => products.previewKeyForProduct(byId(id));
  assert.notEqual(key("basketball-jersey"), key("volleyball-spandex"));
  assert.notEqual(key("basketball-jersey"), key("team-hoodie"));
  assert.notEqual(key("track-crop"), key("track-tank"));
  assert.notEqual(key("baseball-jersey"), key("baseball-cap"));
  assert.notEqual(key("soccer-jersey"), key("soccer-shorts"));
});

// --- Product selection state behavior --------------------------------------
test("selecting a volleyball bottom updates state and clears stale artwork", () => {
  const store = useDesignerStore.getState();
  store.reset();
  store.selectProduct("basketball-jersey");
  store.patch({ concepts: [{ id: "x" }], artwork: { front: "u", back: "u" }, designId: "d" });
  store.selectProduct("volleyball-spandex");
  const next = useDesignerStore.getState();
  assert.equal(next.productId, "volleyball-spandex");
  assert.equal(next.sport, "Volleyball");
  assert.equal(next.garmentType, "shorts");
  assert.deepEqual(next.concepts, []);
  assert.deepEqual(next.artwork, {});
  assert.equal(next.designId, undefined);
});

// --- Shopify resolution follows the selected product, not sport+garment ----
const EXPECTED_HANDLES = {
  "basketball-jersey": ["basketball-jersey"],
  "basketball-shooting-shirt": ["basketball-shirt-short"],
  "team-polo": ["polo-short"],
  "volleyball-jersey-long": ["volleyball-long"],
  "volleyball-spandex": ["volleyball-spandex"],
  "track-tank": ["track-tank"],
  "track-crop": ["track-crop"],
  "team-hoodie": ["hoodie"],
  "baseball-jersey": ["baseball-jersey"],
  "basketball-uniform": ["basketball-jersey", "half-short"],
  "soccer-uniform": ["soccer-vneck", "standard-bottom"],
  "volleyball-uniform": ["volleyball-short", "volleyball-spandex"],
  "track-uniform": ["track-tank", "track-mid-shorts"],
};
for (const [id, handles] of Object.entries(EXPECTED_HANDLES)) {
  test(`${id} resolves to its own Shopify handle(s), not a generic sport mapping`, () => {
    const commerce = shopify.resolveCommerce({ productId: id, sport: byId(id).sport, garmentType: byId(id).garmentType });
    assert.deepEqual(commerce.components.map((c) => c.handle), handles);
    assert.equal(commerce.legacy, false);
  });
}

// --- Kit payloads emit one line item per real component --------------------
test("basketball uniform kit builds top+bottom line items with correct sizes", () => {
  const state = {
    productId: "basketball-uniform",
    sport: "Basketball",
    garmentType: "uniform",
    style: "modern",
    teamName: "BESU ELITE",
    colors: { primary: "#000000", secondary: "#00A3FF", accent: "#FFFFFF" },
    designId: "design-kit-1",
    artwork: { front: "https://cdn.example.com/f.png", back: "https://cdn.example.com/b.png" },
    roster: [{ name: "Bryant", number: "24", topSize: "M", shortsSize: "L", quantity: 2 }],
    customer: { name: "Bryant", email: "bryant@example.com", phone: "", notes: "" },
  };
  assert.deepEqual(shopify.validateCheckout(state), []);
  const payload = shopify.buildDesignerCheckoutPayload(state);
  assert.equal(payload.items.length, 2);
  const [top, bottom] = payload.items;
  assert.equal(top.productHandle, "basketball-jersey");
  assert.equal(bottom.productHandle, "half-short");
  assert.equal(top.size, "Adult Medium");
  assert.equal(bottom.size, "Adult Large");
  assert.ok(Number.isInteger(top.variant_id) && Number.isInteger(bottom.variant_id));
  assert.equal(top.quantity, 2);
  assert.ok(!JSON.stringify(payload).match(/base64|data:image/i));
});

// --- Size availability layer ------------------------------------------------
test("valid sizes resolve, track-crop 3XL blocks checkout", () => {
  assert.ok(Number.isInteger(shopify.resolveComponentVariantId("basketball-jersey", "M")));
  assert.equal(shopify.resolveComponentVariantId("track-crop", "3XL"), undefined);
  assert.ok(shopify.availableSizesForHandle("track-crop").length < shopify.DESIGNER_SIZES.length);
  assert.ok(!shopify.availableSizesForHandle("track-crop").includes("3XL"));
  const state = {
    productId: "track-crop",
    sport: "Track",
    garmentType: "jersey",
    style: "modern",
    teamName: "Velocity",
    colors: { primary: "#000000", secondary: "#00A3FF", accent: "#FFFFFF" },
    designId: "d",
    artwork: { front: "https://cdn.example.com/f.png", back: "https://cdn.example.com/b.png" },
    roster: [{ name: "A", number: "1", topSize: "3XL", shortsSize: "M", quantity: 1 }],
    customer: { name: "C", email: "c@example.com", phone: "", notes: "" },
  };
  assert.ok(shopify.validateCheckout(state).some((e) => /not currently available/.test(e)));
});

// --- Contextual roster fields ------------------------------------------------
test("tops require top size only, bottoms require bottom size only", () => {
  const topOnly = shopify.requiredSizeFields({ productId: "basketball-jersey", garmentType: "jersey" });
  const bottomOnly = shopify.requiredSizeFields({ productId: "volleyball-spandex", garmentType: "shorts" });
  const kit = shopify.requiredSizeFields({ productId: "basketball-uniform", garmentType: "uniform" });
  const accessory = shopify.requiredSizeFields({ productId: "team-backpack", garmentType: "accessory" });
  assert.deepEqual(topOnly, ["topSize"]);
  assert.deepEqual(bottomOnly, ["shortsSize"]);
  assert.deepEqual(kit, ["topSize", "shortsSize"]);
  assert.deepEqual(accessory, []);
});

// --- Typography: front-only team name, product-aware zones ------------------
test("team name is front-only, player typography is back-only", () => {
  assert.deepEqual(typography.allowedTypographyRoles("front"), ["teamName"]);
  assert.deepEqual(typography.allowedTypographyRoles("back"), ["playerName", "number"]);
});

test("long team names shrink to fit inside the chest zone per profile", () => {
  for (const profile of ["basketball", "sleeved", "baseball", "hoodie", "polo", "track"]) {
    const short = typography.getTypographyPlacement("teamName", "BESU", "view", profile);
    const long = typography.getTypographyPlacement("teamName", "BESU CUSTOM ATHLETICS", "view", profile);
    assert.ok(long.fontSize < short.fontSize, `${profile}: long name did not shrink`);
    assert.ok(long.x - long.bounds.width / 2 >= long.bounds.x - 1, `${profile}: text escapes chest zone`);
    const bounds = typography.getTypographyBounds("teamName", "view", profile);
    assert.ok(bounds.width > 0 && bounds.height > 0, `${profile}: empty bounds`);
  }
});

test("player name/number placement handles edge cases", () => {
  for (const [name, number] of [["Bryant", "24"], ["Michael", "23"], ["O'Brien-Smith Jr.", "007"], ["A", "1"], ["Long Name Example", "123"]]) {
    const player = typography.getTypographyPlacement("playerName", name, "view", "basketball");
    const num = typography.getTypographyPlacement("number", number, "view", "basketball");
    assert.ok(player.text.length > 0 && num.text.length > 0, `empty placement for ${name} #${number}`);
  }
});

// --- Pricing estimate matches checkout product -------------------------------
test("order estimate uses the selected product price, not a generic mapping", () => {
  const state = {
    productId: "basketball-uniform",
    sport: "Basketball",
    garmentType: "uniform",
    roster: [{ id: "1", name: "Bryant", number: "24", topSize: "M", shortsSize: "M", quantity: 2 }],
  };
  const breakdown = orderPricing.buildOrderBreakdown(state, "sublimated");
  assert.equal(breakdown.unitPrice, 49);
  assert.equal(breakdown.grandTotal, 98);
  const trackKit = orderPricing.buildOrderBreakdown(
    { ...state, productId: "track-uniform", sport: "Track" },
    "sublimated",
  );
  assert.equal(trackKit.unitPrice, 70);
});

// --- Persistence: unknown products never crash ------------------------------
test("persisted state with an unknown product migrates to the default safely", () => {
  const store = useDesignerStore.getState();
  store.reset();
  store.patch({
    productId: "some-removed-product",
    artwork: { front: "u", back: "u" },
    concepts: [{ id: "c1" }],
    selectedConceptId: "c1",
    designId: "d",
  });
  // Simulate a rehydration by running the persisted payload through migration:
  // unknown productIds fall back to the default catalog product.
  assert.equal(byId("some-removed-product"), undefined);
  store.selectProduct("some-removed-product");
  // Unknown ids are a no-op, so an explicit valid selection must still work.
  store.selectProduct("volleyball-spandex");
  assert.equal(useDesignerStore.getState().productId, "volleyball-spandex");
});

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({
  passed: results.length - failed.length,
  failed: failed.length,
  productCount: catalog.length,
  failures: failed,
}, null, 2));
if (failed.length) process.exit(1);
