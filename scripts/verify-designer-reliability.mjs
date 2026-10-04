import assert from "node:assert/strict";
import { createLoader } from "./lib/ts-loader.mjs";
let blobUpload;
let blobFailure = false;
const load = createLoader({ stubs: { "@vercel/blob": { put: async (pathname, bytes, options) => {
  blobUpload = { pathname, bytes, options };
  if (blobFailure) throw new Error("private diagnostic");
  return { url: `https://teststore.public.blob.vercel-storage.com/${pathname}`, pathname };
} } } });
const { useDesignerStore: store, sanitizePersistedDesignerState: sanitize } = load("lib/designer/store.ts");
const client = load("lib/designer/generation-client.ts");
const commerce = load("lib/designer/shopify-service.ts");
const storage = load("lib/designer/storage-service.ts");
store.getState().reset();
const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
const originalOrigin = process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN;
const base = { ...store.getState(), prompt: "Premium black orange flame panels", teamName: "EAGLES" };
let calls = 0;
const progressive = [];
globalThis.fetch = async () => {
  const index = calls++;
  if (index === 1) return Response.json({ error: "Invalid input", code: "invalid_input" }, { status: 400 });
  return Response.json({ id: `design-${index}`, assetUrl: `https://app.test/api/designer/asset/2026-10-03/design-${index}.png`, createdAt: new Date().toISOString() });
};
const result = await client.generateConceptSet({ state: base, count: 4, onConcept: (concepts) => progressive.push(concepts.length) });
assert.equal(calls, 4);
assert.equal(result.concepts.length, 3);
assert.equal(result.failures.length, 1);
assert.deepEqual(progressive, [1, 2, 3]);
assert.equal(client.isGenerationInFlight(), false);
for (const code of ["storage_not_configured", "missing_openai_key", "invalid_openai_key", "insufficient_quota"]) {
  let blockedCalls = 0;
  globalThis.fetch = async () => { blockedCalls++; return Response.json({ code }, { status: 503 }); };
  await assert.rejects(client.generateConceptSet({ state: base, count: 4 }), code === "storage_not_configured" ? /storage is not configured/ : undefined);
  assert.equal(blockedCalls, 1, `${code} must stop the concept batch`);
  assert.equal(client.isGenerationInFlight(), false);
}
let partialBlockedCalls = 0;
globalThis.fetch = async () => ++partialBlockedCalls === 1
  ? Response.json({ id: "preserved", assetUrl: "https://app.test/preserved.png", createdAt: new Date().toISOString() })
  : Response.json({ code: "storage_not_configured" }, { status: 503 });
const partialBlocked = await client.generateConceptSet({ state: base, count: 4 });
assert.equal(partialBlockedCalls, 2);
assert.equal(partialBlocked.concepts.length, 1);
assert.equal(partialBlocked.failures.length, 1);
assert.equal(client.isGenerationInFlight(), false);
let sentTeam;
globalThis.fetch = async (_, init) => {
  sentTeam = JSON.parse(init.body).teamName;
  return Response.json({ id: "exact-team", assetUrl: "https://app.test/team.png", createdAt: new Date().toISOString() });
};
store.getState().patch({ ...base, teamName: "EAGLES" });
await load("hooks/use-designer-generation.ts").generateConcepts("uniform for a team called the Galactic with space theme", 1);
assert.equal(sentTeam, "EAGLES", "typed team wording must remain authoritative over descriptive brief extraction");
let retryCalls = 0;
globalThis.fetch = async () => ++retryCalls === 1
  ? Response.json({ code: "rate_limited" }, { status: 429 })
  : Response.json({ id: "retry-design", assetUrl: "https://app.test/art.png", createdAt: new Date().toISOString() });
await client.generateUniformKit({ state: base });
assert.equal(retryCalls, 2);
assert.doesNotThrow(() => sanitize({ concepts: "broken", roster: [null], teamName: 4, colors: null }));
assert.equal(sanitize({ ...base, selectedConceptId: "missing", artwork: { front: "bad" } }).selectedConceptId, undefined);
assert.equal(sanitize({ ...base, productId: "removed" }).concepts.length, 0);
const restoredUrl = "https://app.test/api/designer/asset/2026-10-03/revision.png";
const restoredVersion = { id:"revision", prompt:"Cosmic side panels", correction:"Keep structure", colors:base.colors, assetUrl:restoredUrl, createdAt:"2026-10-03T10:00:00.000Z", garmentType:"uniform", view:"front", mode:"refine" };
const validPersisted = { ...base, productId:"basketball-uniform", concepts:[{ id:"chosen",label:"Chosen",direction:"Cosmic",prompt:"Cosmic uniform",assetUrl:restoredUrl,colors:base.colors,colorsEnabled:true,createdAt:restoredVersion.createdAt,designId:"original" }], selectedConceptId:"chosen", artwork:{front:restoredUrl,back:restoredUrl}, history:[restoredVersion,{...restoredVersion,assetUrl:"javascript:invalid"},null],roster:[{id:"preview-player",name:"Carter",number:"8",topSize:"M",shortsSize:"M",quantity:3}],previewPlayerId:"preview-player" };
const restored = sanitize(validPersisted);
assert.deepEqual(restored.history,[restoredVersion]);
assert.equal(restored.previewPlayerId,"preview-player");
assert.equal(sanitize({...validPersisted,selectedConceptId:"missing"}).history.length,0);
assert.equal(sanitize({...validPersisted,history:[{...restoredVersion,garmentType:"shorts"}]}).history.length,0);
assert.equal(sanitize({...validPersisted,previewPlayerId:"missing-player"}).previewPlayerId,undefined);
assert.throws(() => commerce.resolveCommerce({ ...base, productId: "unknown" }));
process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN = "https://store.test";
const listeners = new Set();
const parent = {};
globalThis.window = { parent, location: { origin: "https://app.test" }, setTimeout, clearTimeout,
  addEventListener: (_, callback) => listeners.add(callback), removeEventListener: (_, callback) => listeners.delete(callback) };
const emit = (origin, source, ok) => { for (const listener of listeners) listener({ origin, source, data: { type: "besu:checkout:ack", ok } }); };
let settled = false;
const ack = commerce.awaitCheckoutAck(1000).then((value) => { settled = true; return value; });
emit("https://evil.test", parent, true);
emit("https://store.test", {}, true);
emit("https://store.test", parent, "yes");
await Promise.resolve();
assert.equal(settled, false);
emit("https://store.test", parent, true);
assert.equal((await ack).ok, true);
assert.equal(listeners.size, 0);
assert.equal((await commerce.awaitCheckoutAck(5)).ok, false);
const oldBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
const oldStoreId = process.env.BLOB_STORE_ID;
const oldOidc = process.env.VERCEL_OIDC_TOKEN;
process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_teststore_testonly";
delete process.env.BLOB_STORE_ID;
delete process.env.VERCEL_OIDC_TOKEN;
assert.equal(storage.isAllowedDesignerAssetUrl("https://teststore.public.blob.vercel-storage.com/generated/2026-10-03/design.png"), true);
for (const url of [
  "https://otherstore.public.blob.vercel-storage.com/generated/2026-10-03/design.png",
  "https://teststore.public.blob.vercel-storage.com/other/design.png",
  "https://teststore.public.blob.vercel-storage.com/generated/2026-10-03/design.png?query=1",
  "https://user@teststore.public.blob.vercel-storage.com/generated/2026-10-03/design.png",
  "https://storage.test/storage/v1/object/public/designer-artwork/generated/2026-10-03/design.png",
]) assert.equal(storage.isAllowedDesignerAssetUrl(url), false);
const png = new Uint8Array([137,80,78,71,13,10,26,10,0]);
const saved = await storage.storeGeneratedAsset(png, "test-design", { publicOrigin: "https://app.test" });
assert.equal(saved.bucket, "teststore");
assert.equal(storage.isDurableDesignerAssetUrl(saved.url), true);
assert.equal(blobUpload.options.access, "public");
assert.equal(blobUpload.options.allowOverwrite, false);
assert.equal(blobUpload.options.addRandomSuffix, false);
assert.equal(blobUpload.options.contentType, "image/png");
assert.ok(blobUpload.options.abortSignal instanceof AbortSignal);
assert.deepEqual(new Uint8Array(blobUpload.bytes), png);
blobFailure = true;
await assert.rejects(storage.storeGeneratedAsset(png, "failed-design", { publicOrigin: "https://app.test" }), error => error.code === "storage_error" && !error.message.includes("private diagnostic"));
blobFailure = false;
process.env.BLOB_STORE_ID = "store_wrongstore";
assert.throws(() => storage.durableStorageConfig(), /configuration is invalid/);
delete process.env.BLOB_READ_WRITE_TOKEN;
process.env.BLOB_STORE_ID = "store_teststore";
process.env.VERCEL_OIDC_TOKEN = "test-oidc";
assert.equal(storage.durableStorageConfig().storeId, "teststore");
delete process.env.BLOB_READ_WRITE_TOKEN;
delete process.env.BLOB_STORE_ID;
delete process.env.VERCEL_OIDC_TOKEN;
assert.equal(storage.durableStorageConfig(), null);
const oldVercel = process.env.VERCEL;
process.env.VERCEL = "1";
assert.throws(() => storage.assertArtworkStorageConfigured(), error => error.code === "storage_not_configured");
process.env.BLOB_STORE_ID = "store_teststore";
assert.equal(storage.durableStorageConfig().storeId, "teststore");
assert.throws(() => storage.assertArtworkStorageConfigured(), error => error.code === "storage_not_configured");
storage.assertArtworkStorageConfigured("runtime-header-oidc");
await storage.storeGeneratedAsset(png, "oidc-header-design", { publicOrigin: "https://app.test", oidcToken: "runtime-header-oidc" });
assert.equal(blobUpload.options.oidcToken, "runtime-header-oidc");
delete process.env.BLOB_STORE_ID;
if (oldVercel === undefined) delete process.env.VERCEL; else process.env.VERCEL = oldVercel;
await assert.rejects(storage.storeGeneratedAsset(new Uint8Array([1, 2, 3]), "bad-png", { publicOrigin: "https://app.test" }), error => error.code === "invalid_asset");
for (const [key, value] of Object.entries({ BLOB_READ_WRITE_TOKEN: oldBlobToken, BLOB_STORE_ID: oldStoreId, VERCEL_OIDC_TOKEN: oldOidc })) {
  if (value === undefined) delete process.env[key]; else process.env[key] = value;
}
globalThis.fetch = originalFetch;
globalThis.window = originalWindow;
if (originalOrigin === undefined) delete process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN; else process.env.NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN = originalOrigin;
const logoRoute = load("app/api/designer/logo/route.ts");
const invalidLogo = new FormData();
invalidLogo.set("file", new File(["not a PNG"], "logo.png", { type: "image/png" }));
const invalidLogoRequest = new Request("https://app.test/api/designer/logo", { method: "POST", body: invalidLogo });
const invalidLogoResponse = await logoRoute.POST(invalidLogoRequest);
assert.equal(invalidLogoResponse.status, 400);
assert.equal((await invalidLogoResponse.json()).code, "invalid_upload");
const generationRoute = load("app/api/designer/generate/route.ts");
const oldMock = process.env.DESIGNER_MOCK_AI;
process.env.DESIGNER_MOCK_AI = "true";
const input = { garmentType: "uniform", productId: "not-a-product", designDescription: "Clean orange geometric panels", teamName: "EAGLES", view: "front", requestId: crypto.randomUUID() };
const request = (body, headers = {}) => {
  const req = new Request("https://app.test/api/designer/generate", { method: "POST", body, headers: { "Content-Type": "application/json", ...headers } });
  Object.defineProperty(req, "nextUrl", { value: new URL(req.url) });
  return req;
};
assert.equal((await generationRoute.POST(request(JSON.stringify(input)))).status, 400);
assert.equal((await generationRoute.POST(request("{"))).status, 400);
assert.equal((await generationRoute.POST(request("{}", { "content-length": "12000001" }))).status, 413);
const valid = await generationRoute.POST(request(JSON.stringify({ ...input, productId: "track-crop", requestId: crypto.randomUUID() })));
assert.equal(valid.status, 200);
assert.ok((await valid.json()).assetUrl.includes("product=track-crop"));
// Exercise actual provider request construction for all three operations. The
// live account rejects transparent backgrounds for the pinned GPT Image 2 model.
const providerEnv = { OPENAI_API_KEY: process.env.OPENAI_API_KEY, BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN, BLOB_STORE_ID: process.env.BLOB_STORE_ID };
process.env.DESIGNER_MOCK_AI = "false";
process.env.OPENAI_API_KEY = "test-provider-key";
process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_teststore_testonly";
delete process.env.BLOB_STORE_ID;
let providerRequest;
globalThis.fetch = async (url, init) => {
  if (url.includes("api.openai.com")) {
    providerRequest = { url, body: init.body };
    return Response.json({ data: [{ b64_json: Buffer.from(png).toString("base64") }] });
  }
  return new Response(png, { headers: { "content-type": "image/png" } });
};
for (const mode of ["generate", "refine", "color_variation"]) {
  const body = { ...input, productId: "basketball-uniform", mode, colors: { primary: "#101820", secondary: "#00A3FF", accent: "#FFFFFF" }, requestId: crypto.randomUUID(), ...(mode !== "generate" ? { previousAssetUrl: "https://teststore.public.blob.vercel-storage.com/generated/2026-10-03/design.png", correction: "Preserve structure and change panels" } : {}) };
  const response = await generationRoute.POST(request(JSON.stringify(body)));
  assert.equal(response.status, 200, `${mode} provider path succeeds`);
  assert.equal((await response.json()).mock, false);
  const upstream = mode === "generate" ? JSON.parse(providerRequest.body) : Object.fromEntries(providerRequest.body.entries());
  assert.equal(upstream.model, "gpt-image-2");
  assert.equal(upstream.background, "opaque");
  assert.equal(upstream.output_format, "png");
  assert.equal(upstream.size, "1536x1024");
  assert.equal(upstream.quality, "high");
  if (mode !== "generate") {
    assert.ok(providerRequest.url.endsWith("/edits"));
    assert.deepEqual(new Uint8Array(await upstream.image.arrayBuffer()), png);
  }
}
globalThis.fetch = originalFetch;
for (const [key, value] of Object.entries(providerEnv)) {
  if (value === undefined) delete process.env[key]; else process.env[key] = value;
}
if (oldMock === undefined) delete process.env.DESIGNER_MOCK_AI; else process.env.DESIGNER_MOCK_AI = oldMock;
const emailRoute = load("app/api/designer/order-confirmation/route.ts");
const oldToken = process.env.DESIGNER_ORDER_CONFIRMATION_TOKEN;
const oldHost = process.env.SMTP_HOST;
process.env.DESIGNER_ORDER_CONFIRMATION_TOKEN = "test-notification-token";
delete process.env.SMTP_HOST;
assert.equal((await emailRoute.POST({ headers: new Headers(), json: async () => ({}) })).status, 403);
assert.equal((await emailRoute.POST({ headers: new Headers({ authorization: "Bearer test-notification-token" }), json: async () => ({ customerName: "Test", customerEmail: "invalid" }) })).status, 400);
assert.equal((await emailRoute.POST({ headers: new Headers({ authorization: "Bearer test-notification-token" }), json: async () => ({ customerName: "Test", customerEmail: "test@example.com" }) })).status, 503);
if (oldToken === undefined) delete process.env.DESIGNER_ORDER_CONFIRMATION_TOKEN; else process.env.DESIGNER_ORDER_CONFIRMATION_TOKEN = oldToken;
if (oldHost === undefined) delete process.env.SMTP_HOST; else process.env.SMTP_HOST = oldHost;
console.log("PASS reliability: progressive partial results, bounded retry, corrupted persistence, product rejection, ACK spoofing/timeout, durable upload and asset allowlist, actual route validation and protected email failures");
