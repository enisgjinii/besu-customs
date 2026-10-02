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

`OPENAI_API_KEY` remains server-only. The image model is deliberately hard-pinned in server code to `gpt-image-2`; there is no environment override or fallback model.

Generated PNGs are saved locally (`.designer-assets/`) or returned inline on serverless — no Supabase/Blob storage is required for the designer flow. The Supabase keys in `.env.example` belong to legacy admin/3D routes only.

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
