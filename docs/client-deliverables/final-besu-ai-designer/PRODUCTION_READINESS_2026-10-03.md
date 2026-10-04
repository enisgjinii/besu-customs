# BESU Customs — repository readiness, 2026-10-03

Baseline inspected: clean `main`, HEAD `ab295c4444bac819ff8c388fe0f5a2cbb6094a02`. Work proceeds from that baseline; legacy 3D source is retained. Changes are local and uncommitted. No deployment, DNS modification, email delivery or real order placement was performed.

## Changes

- Four-concept batches publish completed options progressively, isolate failures and retain successful siblings. Requests use bounded transient retries, client deadlines, cancellation and guards against applying results to another product/concept. The upstream deadline covers response-body consumption; client cancellation propagates to the upstream request where supported by the runtime.
- Generation sends the canonical product ID; the server resolves product/sport/garment context itself and rejects unknown products. Input bodies are bounded while reading. Full 800-character customer briefs are retained when creative directions are appended. The configured normalized OpenAI key is actually used for authentication.
- Typed Team wording is authoritative. Natural-language extraction no longer absorbs “with space theme” into a team name. SVG glyph width is measured, fitted within product bounds and carried into exports. Team-only edits require no image generation.
- Checkout ACKs require the parent frame, expected origin and a strict boolean result. The listener is registered before sending. Cart confirmation is accurately described as a cart operation. The cart ACK no longer triggers an order-received email.
- Serverless production requires durable artwork storage before any paid image call. A Supabase Storage adapter uses dedicated server-only credentials, immutable UUID paths and restricted edit URL recognition. No production fallback to ephemeral/inline order artwork is allowed.
- Persisted and saved state is validated; invalid product/selection/artwork is reset without discarding valid customer inputs. Shared briefs now preserve canonical product IDs and validate decoded payloads. Storage-save errors are surfaced.
- JPEG/WebP/PNG logos are decoded, scaled with their aspect ratio preserved and normalized to PNG before upload. Failed uploads no longer pretend an unsaved inline logo was durably stored.
- Production PDFs retain the canonical product label and paginate all roster entries/notes. ZIP metadata includes canonical product, concept, pricing and artwork references. SVG is documented as raster artwork plus SVG overlays.
- Removed the demo “Quick sample” roster control, incorrect “Team text in artwork” copy and fake text/numbers baked into mock imagery. Mock previews are visibly labelled; mock geometry now follows selected product families and the same board centers as typography.
- The retained email endpoint requires a server token, validates payloads, returns a failure when SMTP is unavailable, bounds SMTP timeouts and uses safe logging. Hardcoded CC recipients were replaced by optional server configuration.

## Verification

- `pnpm install --frozen-lockfile`: pass.
- `pnpm typecheck`: pass.
- `pnpm lint`: pass.
- `pnpm test:designer`: pass, including 129 canonical catalog checks, executable reliability/route regressions, and the previously failing team extraction test.
- `pnpm build`: pass on Next.js 16.2.11.
- `node scripts/qa-designer-flow.mjs http://localhost:3200`: **37 passed, 0 failed**, explicit mock mode. Actual customer interactions, four requests, concept selection, reference edits, roster, pricing, downloads, local parent receiver, keyboard/reduced-motion and responsive checks. No uncaught browser exceptions, unexpected console errors or failed network requests in the isolated final run.
- `node scripts/qa-designer-products.mjs http://localhost:3200`: **5 mobile product scenarios passed**: Basketball Uniform, Volleyball Long Sleeve, Soccer Jersey, Track Crop and Team Backpack. Short wording, ST. AGNES, LOS ANGELES ELITE BASKETBALL and 60 wide glyphs fit within measured bounds without further AI requests. Accessory has no garment typography.
- Layouts checked: 360, 375, 390×844, 430×932, tablet portrait/landscape, laptop, 1440 desktop and 1920 wide desktop.
- Actual PNG, front/back SVG, PDF and ZIP downloads were decoded. PDF was rendered and visually inspected; extracted text includes GALACTIC, Basketball Uniform, Bryant, Carter and production notes. ZIP includes six files and a $245 estimate for five $49 basketball kits. Downloaded copies are retained locally under `.designer-assets/qa-exports/` (ignored by Git).
- Current tracked text scan found no OpenAI secret, Google OAuth secret or private-key material matching the audited patterns. Environment/credential files are ignored. Historical credential rotation is not verified by this scan.

## Real AI boundary

No OpenAI key exists in the shell or checked development environment files. **No real OpenAI generation was performed in this pass**, and no current four-concept latency, rate-limit capacity or professional image-quality acceptance is claimed. Earlier live screenshots/timings are historical and do not certify these changes. Mock results certify application flow only.

## Shopify and public-domain boundary

Payload component mapping and local receiver ACK passed. Executable tests reject spoofed frame/origin ACKs, malformed boolean ACKs and timeout. The actual production theme receiver, live inventory, current variant prices, bundle discounts and paid checkout were not verified.

Read-only HTTP checks on 2026-10-03:

- `https://c3e270-bf.myshopify.com/products.json?limit=250` returned **429**, preventing product/price verification.
- `https://besucustoms.com` returned a final **200** after redirecting to **https://www.ironstarhelsinki.com/**, an unrelated destination. The custom-domain launch dependency remains unresolved outside this repository.

## External launch dependencies

1. Configure a valid OpenAI key/billing and perform Bryant/Michael real four-concept quality and timing acceptance, including selected-master refinement/recolor.
2. Configure the dedicated public artwork bucket/credentials and verify a real upload remains retrievable from Shopify/production systems. Live storage was not verified; the adapter upload/allowlist was tested with controlled HTTP fixtures.
3. Deploy the documented Shopify receiver, set its exact HTTPS origins, verify all real variants/inventory and configure matching kit bundle pricing/discounts. Repository estimates do not apply Shopify discounts automatically.
4. Repair the custom-domain redirect/hosting/DNS through its external owner and confirm historic Google OAuth credential rotation.

Repository customer flow is substantially hardened and locally verified. Production commercial acceptance remains conditional on these external checks.

Setup: `docs/markdown/BESU_2D_DESIGNER_SETUP.md`. Receiver specification: `docs/markdown/BESU_SHOPIFY_RECEIVER.md`. Browser evidence: `qa-results.json`, `product-qa-results.json` and `evidence/` in this directory.
