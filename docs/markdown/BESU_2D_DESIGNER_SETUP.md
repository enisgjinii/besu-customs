# BESU 2D AI Uniform Designer

Production customer flow for Besu Customs: GPT Image 2 creates typography-free garment artwork, and the application composites exact customer wording deterministically. Approved uploaded logos remain app-composited, while team/player names and numbers stay as structured roster data instead of being baked into the master image. Four distinct master concepts are generated, one is selected, then that same master render can be refined or recolored before roster, export, and Shopify checkout.

## Customer journey

1. **Product** — choose jersey, shorts, or coordinated uniform.
2. **AI Brief** — team name + visual uniform description (+ optional inspiration, logo reference, guide colors).
3. **Concepts** — compare 1–4 finished master concepts. Four-concept mode uses Cosmic Energy, Velocity Cut, Heritage Court, and Elite Minimal as creative directions only; all use the same quality/presentation contract.
4. **Refine AI** — edit the selected master image instead of regenerating from scratch.
5. **Roster** — player names, sizes, numbers, quantities. Back typography is rendered separately from AI artwork.
6. **Order** — customer details, PNG/SVG/PDF/ZIP export, Shopify `besu:checkout`.

Refine, Roster, and Order are locked until `selectedConceptId` exists. Selecting a concept keeps one master render URL/design ID for downstream edit/reference workflows.

## Hybrid generation contract

`lib/designer/openai-service.ts` requires one **1536×1024 master uniform board**:

- FRONT is fixed in the left half; BACK is fixed in the right half;
- both views use the same garment cut, scale, camera, lighting, colors, trims, piping, gradients, panels, motifs and seam logic;
- basketball uses sleeveless jersey + matching shorts;
- the render is a professional ecommerce/product presentation, not a flat texture, UV map, sketch or random sample;
- the image model renders **no team name, player name, player number, labels, pseudo-text, fake letters, sponsors or invented logos**;
- the FRONT upper-chest region is kept visually usable as a typography safe zone, and the application renders the exact customer team name there deterministically — never AI-spelled, never floating outside the garment;
- the BACK upper-name and central-number regions are likewise kept usable, and the application renders roster player name/number there deterministically;
- an uploaded approved logo is composited by BESU, not hallucinated by the image model.

The free-form brief is sanitized so the literal team name never reaches the image model (it is replaced with "the team"). Exact customer wording is owned end-to-end by the deterministic SVG overlay in `components/designer/uniform-typography-overlay.tsx`, with product-aware chest zones defined in `lib/designer/typography.ts` (`TYPOGRAPHY_PROFILES`). Uploaded logos are still composited by `components/designer/approved-logo-overlay.tsx`.

Basketball boards measure visible torso bounds against the neutral studio background, so lettering follows slight front/back composition shifts instead of fitting the whole board. Uncertain image detection falls back to conservative canonical zones. Exports wait for the same settled placement used by the preview. Persisted refinement/recolor history and the selected preview player are validated and restored on reload; unsafe or mismatched versions are discarded.

## Front/back presentation

`components/designer/garment-canvas.tsx` crops the same master concept into a true FRONT or BACK view. The user switches views with one click; no manual pan/zoom is required. The same SVG typography layer is used in previews and production exports, so the visible customer wording matches the order data.

## AI modes

- `generate` — create a new master concept from the visual brief.
- `refine` — edit the selected master render and keep every unmentioned element stable.
- `color_variation` — edit the selected master render with a geometry lock; only the palette should change.
- team-name changes — instant local overlay updates only; they never trigger AI regeneration.

## Architecture

| Area | Location |
| --- | --- |
| UI shell | `components/designer/` |
| Master preview + front/back crop | `components/designer/garment-canvas.tsx` |
| Approved logo overlay | `components/designer/approved-logo-overlay.tsx` |
| Typography placement | `lib/designer/typography.ts` |
| Concept selection | `components/designer/concept-panel.tsx` |
| State | `lib/designer/store.ts` |
| 1–4 concept generation | `lib/designer/generation-client.ts` |
| AI prompt contract | `lib/designer/openai-service.ts` |
| Generate/edit API | `app/api/designer/generate/route.ts` |
| Storage | `lib/designer/storage-service.ts` |
| Shopify | `lib/designer/shopify-service.ts` |
| Export | `lib/designer/export-service.ts` |

## Shopify and exports

The existing checkout handoff remains `{ type: "besu:checkout", payload }`. Team name, player name and player number continue to be separate structured order properties; AI artwork URLs remain the master image references.

PNG/SVG/PDF/ZIP remain available. Production capture exports fitted true front/back crops from the selected master image. The compact jsPDF production report includes both views, design metadata, palette, pricing, roster, contact details and notes.

## Product catalog and commerce (canonical model)

The selected `DesignerProduct` in `lib/designer/products.ts` is the single source of truth for product UI, pricing, Shopify checkout, AI prompt context, typography placement and preview. The catalog holds 35 customer-facing selections across Basketball, Volleyball, Soccer, Baseball, Flag Football, Track, Training and Accessories.

- Each product lists real Shopify components (`handle` values all exist in `SHOPIFY_VARIANTS_BY_PRODUCT`). Kits (e.g. Basketball Uniform = `basketball-jersey` + `half-short`) emit one checkout line item per component — never a magic set handle with no variants.
- Kits use an intentional bundle price when one is defined (never the component sum); otherwise the price is the component sum. The order estimate (`lib/designer/order-pricing.ts`) and checkout resolve from the same product, so they cannot disagree.
- Sizes translate per handle: `track-crop` uses its own X-Small…2XL scale (3XL unavailable and blocks checkout); `backpack` / `duffle-bag` / `baseball-caps` resolve to `Default Title`. The roster form only asks for sizes the selected product needs.
- `NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN` must be a valid HTTPS URL in production. The app sends `{ type: "besu:checkout", payload }` and only reports success after the Shopify theme receiver replies `{ type: "besu:checkout:ack", ok: true }` (see `lib/designer/shopify-service.ts` for the exact receiver contract, which lives outside this repository).

## Environment

```text
OPENAI_API_KEY=
DESIGNER_MOCK_AI=false
NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN=
```

`OPENAI_API_KEY` remains server-only. The image model is deliberately hard-pinned in server code to `gpt-image-2`; there is no environment override or fallback model.

Local development saves PNGs under `.designer-assets/`. Production uses **Vercel Blob**, with no Supabase dependency in designer storage.

Connect a **public** Blob store named `besu-designer-artwork` to this Vercel project for Production and Preview. Configure either:

```text
BLOB_READ_WRITE_TOKEN=<server-only Blob read/write token>
```

or `BLOB_STORE_ID` with Vercel-managed OIDC. At runtime Vercel supplies the token in `x-vercel-oidc-token`; the generation and logo routes pass it to the storage preflight and SDK. `VERCEL_OIDC_TOKEN` is the build/local alternative. Do not copy OIDC tokens manually. Redeploy after connecting storage. The Blob store ID is derived from a standard static token when `BLOB_STORE_ID` is absent.

Generation and reference-image edits use `gpt-image-2`, high quality, a `1536x1024` PNG and `background: "opaque"`. The live production account rejected transparency, so the artwork prompt uses a neutral studio board. Never silently substitute preview artwork when a provider request fails.

Store only PNG garment artwork and approved logos, maximum 20 MB. Uploads run server-side with a 30-second deadline and immutable UUID paths. Public URLs are intentional for Shopify fulfilment and do not expire. Do not upload customer contact/roster data. No client-upload endpoint or public write credentials are exposed. Refinement accepts only generated PNG paths in this configured store; another Blob store is rejected. Upload failure never falls back to ephemeral production artwork. Missing configuration blocks generation before OpenAI.

The development inline fallback is not a production order store. Browser persistence strips inline assets; stale selections without artwork are cleared during hydration. Old Supabase artwork URLs are no longer accepted for refinement; regenerate those designs. Legacy admin/auth integrations are outside the designer storage migration.

Reference: https://vercel.com/docs/vercel-blob/using-blob-sdk

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm test:designer
pnpm build
```

`pnpm test:designer` verifies the no-AI-typography prompt contract, fixed master-board front/back rules, exact SVG typography (including product-aware chest zones), edit-based color preservation, four-concept selection flow, the 35-product catalog commerce contract (valid Shopify handles, kit line items, size availability, product-driven pricing), Shopify payload integrity and storage rules. `.github/workflows/designer-quality.yml` runs the same lint/type/test/build gate for designer changes.

The repository also keeps `scripts/qa-designer-flow.mjs` for browser-level desktop/tablet/mobile flow verification.

### Bryant / Michael acceptance scenario

1. Select **Basketball Uniform** and enter the team wording exactly as it should print.
2. Describe the visual theme without relying on AI to spell customer text.
3. Generate four concepts and confirm all four use the same professional presentation, proportions and front-left/back-right layout.
4. Confirm no concept contains AI-generated fake words, numbers, sponsor marks or invented logos.
5. Confirm the exact team name appears cleanly inside the FRONT chest zone via the app typography layer (not AI-spelled), with no floating label or plate.
6. Select a concept and switch Front/Back without dragging or zooming.
7. Add a roster player and confirm player name/number render only on the back.
8. Apply a new palette and confirm the edit uses the selected master render as reference and preserves design geometry.
9. Apply a targeted visual refinement and confirm front/back remain one synchronized design system.
10. Export front/back and confirm the exact team name renders on the FRONT via the app overlay with no floating text plate, and the compact PDF contains the full production/order summary.
11. Confirm Shopify retains the selected design ID, master artwork URL, team name, player name and player number as separate structured data.

## Recovery and verification boundaries

Concepts execute serially to avoid the previously observed upstream contention. Completed options appear progressively, and individual failures retain successful siblings. Selection unlocks after the batch finishes. Stop generating cancels the client request and preserves completed options. Each request has a 270-second client deadline; the upstream 240-second deadline covers response-body reading. Only explicit transient rate-limit/service failures receive two bounded retries with the same request ID; billing, authentication, validation and timeout errors are not automatically retried.

Run `node scripts/qa-designer-products.mjs http://localhost:3200` for narrow-mobile basketball, volleyball, soccer, track crop and accessory journeys plus short, long and 60-character wide-glyph typography. Run the browser suites sequentially because they share the server IP generation budget.

Run `node scripts/verify-designer-reliability.mjs` for partial failures, retries, corrupt persistence, product rejection, ACK spoofing/timeout and mocked storage upload. Run `node scripts/qa-server.mjs start 3200`, then `node scripts/qa-designer-flow.mjs http://localhost:3200` for **mock** browser QA. The inert `/designer-checkout-harness.html` page is solely a local receiver harness and does not access Shopify. Mock browser results do not certify live AI quality or the production theme.

SVG files contain raster AI imagery with SVG typography/logo overlays; they are not editable garment vectors. Production ZIP metadata includes the canonical product, selected concept, artwork, palette, pricing, roster and contact fields.

The cart ACK confirms a cart operation, not a paid order. The application no longer sends an “order received” email from a cart ACK. Use Shopify's order notifications or a verified server-side order webhook. The retained order-confirmation endpoint requires `Authorization: Bearer <DESIGNER_ORDER_CONFIRMATION_TOKEN>`; this token must never be sent to the browser. Missing SMTP returns a failure; optional `DESIGNER_ORDER_CC` configures server-side notification recipients instead of hardcoded personal addresses.

Production dependencies: configured OpenAI key/billing and empirical four-concept quality acceptance; durable artwork bucket/credentials and a live retrieval check; deployed Shopify receiver with verified variants/prices and the correct HTTPS parent origin. The local mapping tests certify repository consistency, not current store inventory or price. Historical Google OAuth exposure still requires credential rotation outside this repository.

See [Shopify receiver implementation](BESU_SHOPIFY_RECEIVER.md).
