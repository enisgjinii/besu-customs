# BESU Customs
## AI Uniform Designer - Final Production Acceptance Report

AI Uniform Designer
Final Production Acceptance Report

Detailed English release report | 4 October 2026

READY PENDING EXTERNAL ACCEPTANCE

Prepared for Michael Baptiste / Bryant. This report records the real production customer journey, retained artwork, exports, automated checks, fixes, and remaining external acceptance boundaries.

Tested application commit: bcff63cd2a9fd3eb58e15237796f46744ea4d811

Production: https://besu-customs.vercel.app

![Real production GPT Image 2 concepts. Screenshots and artwork in this report come from the live run; customer details and roster values are acceptance fixtures.](../live-production-release-2026-10-04/evidence/live-03-desktop-four-concepts.png)

## 1. Executive summary and acceptance boundaries

The paid production browser run passed 37 checks; one store-handoff check was blocked by missing external Shopify configuration. Four real concepts, one reference-image refinement, and one recolor returned durable PNG artwork. After the visual typography fix, a fresh production follow-up passed 19 checks with 0 failures using those same six saved images and zero new AI calls.

Commercial release status remains pending external acceptance because the deployed Shopify receiver, live variants/cart pricing, and verified-order email delivery could not be proved against the intended store. The designer and its artwork pipeline are live.

| Boundary | Code | Live result | Status |
| --- | --- | --- | --- |
| Quality gate | PASS | GitHub CI and local gate green | PASS |
| GPT Image 2 | PASS | 4 concepts + refine + recolor; no mock output | PASS |
| Durable artwork | PASS | Blob write, separate reads, edit references | PASS |
| Production browser | PASS | 37 core checks + 19 follow-up; store handoff blocked | PASS |
| Shopify receiver contract | PASS | Executed origin/window/strict-ACK tests | PASS - contract |
| Real Shopify receiver/cart | PASS | Historical shop 404; domain redirects | BLOCKED |
| Live variant/pricing sample | PASS | Store not available for acceptance | BLOCKED |
| Order confirmation | PASS | Anonymous production request rejected (403) | BLOCKED - live send |

No paid Shopify order was placed. No email was sent to Michael, Bryant, or fixture addresses. Production did not post a checkout payload with the parent origin unconfigured; this safe external boundary remains blocked.

## 2. Production setup, storage, and fixes

Step 1: retain the configured server-only OPENAI_API_KEY for Production and Preview. Confirm availability without displaying its value. Generation remains hard-pinned to gpt-image-2; production mock fallback is prohibited.

Step 2: connect the dedicated public Vercel Blob store besu-designer-artwork to Production and Preview in IAD1. BLOB_STORE_ID identifies the artwork store; managed OIDC supplies write authorization. Artwork URLs are public; contact and roster data are not uploaded to Blob.

Step 3: pass Vercel's x-vercel-oidc-token runtime header into storage preflight and upload options. The original environment-only check incorrectly rejected the connected store. Runtime-header and missing-credential regression tests now cover this boundary.

![Vercel dashboard: dedicated artwork store connected to the BESU project for Production and Preview using managed OIDC.](../live-production-release-2026-10-04/evidence/01-blob-production-connection.png)

Step 4: use an opaque neutral studio background for generation and edits. The live account rejected background=transparent with HTTP 400. The corrected generation, refine, and recolor request bodies are covered by executed route tests.

Step 5: redeploy and verify a real PNG upload before paid AI calls. Production returned HTTP 200, a durable Blob URL, and byte-identical image/png on a separate read. The six AI outputs were independently retrieved again after generation.

Step 6: correct a visual defect revealed by the live artwork. The former 380-unit lettering zone was wider than the generated basketball torso. The overlay now measures neutral-background torso rows per image, centers and fits lettering inside the detected garment, uses conservative fallback bounds, and waits for settled placement before exporting. All four real concepts were rechecked without regenerating them.

Step 7: preserve valid refinement/recolor history on reload. Production replay exposed that sanitization kept the approved master but discarded its version list. A validated history schema now restores safe same-garment versions and the selected preview player; malformed versions, unsafe URLs, stale selection, and mismatched garment versions are discarded independently.

## 3. Product selection and catalog integrity

Step 1: open Product. Choose Basketball Uniform. The selected product owns garment type, preview family, AI description, roster size rules, price estimate, export metadata, and Shopify components.

Step 2: change product and confirm old concepts/artwork are cleared. The live browser exercised basketball jersey, uniform, spandex, and hoodie previews, then returned to the intended uniform. Product selection visibly changed the silhouette.

Step 3: filter by sport. The canonical catalog contains 35 products; the live volleyball filter returned six. Automated catalog validation passed 129 checks across all 35 products, including uniqueness, sizes, pricing, typography, and commerce mapping.

![Production Product step. Canonical products and sport filters are available before generation.](../live-production-release-2026-10-04/evidence/live-01-desktop-initial-product.png)

Coverage distinction: all 35 catalog products were validated programmatically. The controlled paid AI scenario generated Basketball Uniform artwork; it did not purchase 35 separate AI scenarios or validate every current Shopify inventory item.

## 4. Brief, exact customer text, and generation

Step 1: enter GALACTIC as the exact team name. Step 2: retain the starting black / blue / white palette (#0D0D0D / #0033A0 / #FFFFFF); the brief requests electric blue cosmic energy. Step 3: enter the following brief. Step 4: press Generate 4 designs and allow the serialized requests to complete progressively. The explicit Electric Blue palette is applied in the recolor step.

Premium black and deep-space basketball uniform with electric blue cosmic energy, subtle moon and comet details, sharp modern panel geometry, professional ecommerce presentation. Keep the chest visually clean for exact application-rendered team typography.

![Live production brief before the paid generation batch. Customer wording is owned by BESU typography, not model-generated text.](../live-production-release-2026-10-04/evidence/live-02-desktop-ai-brief.png)

Each request uses gpt-image-2, quality=high, size=1536x1024, PNG output, and an opaque studio board. The provider timeout is 240 seconds, client timeout 270 seconds, and Vercel function budget 300 seconds per request. These are limits, not promised render times.

## 5. Four real concepts and measured timings

Step 1: wait for all four separate concept results. Step 2: compare the art directions. Step 3: select one explicitly; no concept is approved automatically. Refinement, roster, and order stay locked until a valid selection exists.

| Operation | HTTP | Seconds | Production evidence |
| --- | --- | --- | --- |
| 1. generate | 200 | 81.887 | mock=false; Blob PNG |
| 2. generate | 200 | 85.630 | mock=false; Blob PNG |
| 3. generate | 200 | 93.032 | mock=false; Blob PNG |
| 4. generate | 200 | 91.684 | mock=false; Blob PNG |
| 5. refine | 200 | 88.066 | mock=false; Blob PNG |
| 6. color_variation | 200 | 87.706 | mock=false; Blob PNG |

The four concept requests used 352.2 seconds of request time in total. This is the sum of observed HTTP request durations; the batch includes additional client scheduling and rendering time. Refinement took 88.1 seconds; recolor took 87.7 seconds.

![All four live concept cards presented together before selection.](../live-production-release-2026-10-04/evidence/live-03-desktop-four-concepts.png)

All six completed responses returned mock=false, localAsset=false, and inlineAsset=false. No generated result points to the deterministic preview renderer or ephemeral serverless disk.

## 6. Raw production artwork and visual review

These are the actual typography-free provider master boards retrieved from durable storage. Front is on the left and back on the right. Exact team/player text is added later by the application. Review assesses the chosen garment, coherent front/back styling, distinct art directions, clean chest space, and absence of invented writing or sponsor marks.

![Concept 1: Cosmic Energy - raw live master.](../live-production-release-2026-10-04/artwork/01-generate.png)

![Concept 2: Velocity Cut - raw live master.](../live-production-release-2026-10-04/artwork/02-generate.png)

![Concept 3: Heritage Court - raw live master.](../live-production-release-2026-10-04/artwork/03-generate.png)

![Concept 4: Elite Minimal - raw live master.](../live-production-release-2026-10-04/artwork/04-generate.png)

Visual acceptance is an inspection of this retained sample, not a guarantee that every future model output will have identical placement or aesthetics. Each paying customer still approves their selected design before production.

## 7. Selection, front/back, and exact typography

Step 1: choose Concept 1. The preview, selectedConceptId, and designId update together. Step 2: switch to Concept 2 and back; the current master follows the selection without stale state. Step 3: toggle front and back. Both views crop the same landscape master instantly.

![Explicitly selected production concept. Application-rendered team typography sits on the front preview.](../live-production-release-2026-10-04/evidence/live-05-desktop-selected-concept.png)

GALACTIC is exact application-rendered SVG text. Team-name-only changes do not invoke OpenAI. Basketball master boards use measured torso bounds to account for slight model composition shifts; uncertain detection uses conservative canonical bounds. Other product profiles retain their established placement. Preview and export share the same settled SVG lettering. Automated tests cover short/long names, shifted image bounds, safe fallback, front-only team text, and back-only roster name/number.

Player details are deterministic order data, not model lettering. The acceptance roster uses Bryant / 24 and Carter / 8, with per-player sizes and quantities.

## 8. Refinement of the selected design

Step 1: open Refine with the chosen master active. Step 2: submit exactly: Make the cosmic side panels slightly more aggressive while preserving the same garment structure and existing design identity. Step 3: inspect the resulting front and back before continuing.

![Live reference-image refinement in the production UI. The selected concept and design ID remain unchanged.](../live-production-release-2026-10-04/evidence/live-06-desktop-refinement.png)

![Actual stored refinement master returned by the OpenAI image edit endpoint.](../live-production-release-2026-10-04/artwork/05-refine.png)

The route retrieved the previously stored PNG and submitted it as the edit reference. The browser verified a new history version while preserving selectedConceptId and designId. Visual review compares motif placement, jersey/shorts cut, panel structure, and shared design identity against the original.

The final production reload recheck retains both refinement and recolor history entries. It also keeps the selected preview player and current durable master, so a refresh does not silently remove the accepted version lineage.

## 9. Color variation without restarting

Step 1: keep the refined design selected. Step 2: apply black, electric blue, and white. Step 3: run one color variation. Step 4: inspect the result; it must remain in the same concept lineage rather than starting a fresh batch.

![Live recolor applied to the active design, preserving its selection and order identity.](../live-production-release-2026-10-04/evidence/live-07-desktop-color-variation.png)

![Actual stored recolor master; it was generated through the reference-image edit path.](../live-production-release-2026-10-04/artwork/06-color_variation.png)

The client made one recolor request. The result appended a history version; the design ID and selected concept remained stable. The palette is an application-owned configuration and the provider receives the current stored artwork as its reference.

## 10. Roster, quantities, sizes, and price estimate

Step 1: add Bryant, number 24, XL jersey / XL shorts, quantity 2. Step 2: add Carter, number 8, M jersey / M shorts, quantity 3. Step 3: change and delete only the intended row, then confirm the retained rows and total quantity.

![Production roster editing with real selected artwork and fixture player details.](../live-production-release-2026-10-04/evidence/live-08-desktop-roster.png)

The acceptance order represents five uniform kits. Both required kit components follow the roster. Deterministic back lettering and player numbers are drawn on the current artwork, separate from the AI master. The UI estimate is USD 49 per kit and USD 245 for five kits; Shopify remains authoritative for actual availability, discounts, and final cart pricing.

Validation rejects invalid product/size combinations and incomplete roster data rather than silently dropping a kit component. A valid kit handoff contains jersey and shorts lines for each player, preserving quantities and per-player properties.

## 11. Order review and customer details

Step 1: open Order. Step 2: review selected product, design, palette, roster, size/quantity totals, and price estimate. Step 3: enter the acceptance customer fixture and notes. Step 4: confirm the order state is valid before exporting or attempting the store handoff.

![Live production order review. Contact fields are acceptance fixtures, not proof of a placed or paid Shopify order.](../live-production-release-2026-10-04/evidence/live-09-desktop-order-review.png)

The browser verifies that customer details persist and that the reviewed state retains the selected artwork/design. The export ZIP ORDER.json is checked against the actual approved state, including productId, designId, team name, pricing, and roster count.

Order confirmation email is a separate server-protected step for a verified order integration. Anonymous browser requests cannot send email; production returned 403. Token and SMTP settings were not provisioned for a live test send, and cart acknowledgement alone is not proof of a paid order.

## 12. Actual production exports and production handoff

Step 1: open the export panel. Step 2: download PNG, SVG, PDF, and ZIP. Step 3: open and decode the resulting files rather than accepting a button click as proof. Step 4: compare front/back artwork and exact typography to the preview.

![Export controls operating on the real approved production design.](../live-production-release-2026-10-04/evidence/live-10-desktop-export-options.png)

![Rendered first page of the actual downloaded production PDF, independently opened and inspected.](../live-production-release-2026-10-04/evidence/live-export-pdf-page-1.png)

The browser retained two PNGs, two SVGs, one PDF, and one ZIP. PNG signatures and dimensions were decoded; SVG contains exact team text and embedded artwork; PDF has a valid PDF header; ZIP was opened and ORDER.json was compared to the approved state. The production PDF was rendered for visual inspection.

SVG retains exact overlay text with an embedded raster master. It is not a fully vectorized, editable sewing pattern. These files are approval/production communication assets; technical print preparation and fabrication tolerances remain manufacturer responsibilities.

## 13. Shopify code contract versus live commerce

SHOPIFY CODE CONTRACT: executed module tests validate payload mapping and strict acknowledgement. They reject spoofed origins/windows, non-boolean success values, invalid variants, missing kit components, and timeout paths. The payload sample was built from the real accepted design state; it is not a live store cart.

| Verified contract | Evidence |
| --- | --- |
| Selected product determines components | Basketball Uniform resolves jersey + shorts atomically |
| Roster quantities and metadata | Four component lines; quantities 2,2,3,3; design and player properties retained |
| ACK shape | besu:checkout:ack with ok: true; strict origin/source checks |
| Receiver success semantics | Documented receiver ACKs after successful cart/add.js response |
| Failure behavior | No success on invalid mapping; ACK spoof/timeout tests pass |

LIVE STOREFRONT / CART: BLOCKED. https://c3e270-bf.myshopify.com/cart.js returned 404. https://www.besucustoms.com redirected to https://www.ironstarhelsinki.com/. The intended live theme/receiver and representative variant/pricing sample could not be identified or accepted from these endpoints.

The production iframe harness attempt received no checkout message because NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN is absent. The app intentionally blocks production handoff in that state. This failed external-boundary check is retained in the original live-qa-results.json; it is not hidden or relabeled as a successful ACK.

Required completion: obtain the exact intended HTTPS storefront origin; configure NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN; deploy and verify the documented receiver; perform one non-paid cart test; retrieve cart.js; check component variants, sizes, quantities, metadata, and total; reject a deliberately failing cart response without a success ACK. Do not clear unrelated cart contents.

No live Shopify cart or paid order is claimed in this report. The store must provide actual bundle/discount behavior that matches any advertised estimate.

## 14. Responsive production experience

The same real approved artwork was restored across nine viewport sizes. No second paid concept batch was used solely for responsive checks. The sweep verified readable concept cards, visible prompt/navigation/canvas, and horizontal overflow at each size. Additional mobile checks exercised roster and order controls.

![390 x 844: live concepts.](../live-production-release-2026-10-04/evidence/live-14-mobile-four-concepts.png)

![390 x 844: roster workflow.](../live-production-release-2026-10-04/evidence/live-16-mobile-roster.png)

| Viewport | Overflow | Result |
| --- | --- | --- |
| Desktop 1440x900 | 0 px | PASS |
| Laptop 1280x800 | 0 px | PASS |
| Tablet portrait 820x1180 | 0 px | PASS |
| Tablet landscape 1180x820 | 0 px | PASS |
| Mobile 390x844 | 0 px | PASS |
| Mobile 430 430x932 | 0 px | PASS |
| Wide desktop 1920x1080 | 0 px | PASS |
| Small mobile 360x800 | 0 px | PASS |
| Mobile 375 375x812 | 0 px | PASS |

## 15. Quality gate, browser health, and security

Commands executed after the production fixes: pnpm lint; pnpm typecheck; pnpm test:designer; pnpm build. All returned exit code 0. The build used Next.js 16.2.11 and generated the production routes successfully. Eight designer verifier scripts cover request construction, catalog/commerce, concept state, validation, reliability, and typography.

| Verification | Result |
| --- | --- |
| ESLint scoped designer gate | PASS - zero warnings |
| TypeScript --noEmit | PASS |
| Designer automated verifier chain | PASS - all eight scripts |
| Next.js production build | PASS |
| GitHub Designer quality | success - tested application commit |
| Paid production browser | 37 passed / 1 external handoff blocked |
| Final production typography/export follow-up | 19 passed / 0 failed; zero new AI calls |
| Unexpected browser console errors | 0 |
| Uncaught runtime exceptions | 0 |
| Unexpected failed network requests | 0 |

Practical accessibility checks passed: prompt focus, named buttons/inputs, image alt handling, and reduced-motion rendering. These are scoped spot checks rather than a full WCAG certification.

The current tracked text-file scan found no OpenAI-key, Google OAuth client-secret, Blob-token, or private-key pattern hits. This does not prove historical credential rotation. Secrets were not displayed in the report or copied to the browser bundle. Runtime asset URLs are restricted to the configured Blob origin and generated PNG path; other-store, credential-bearing, query, and unapproved legacy storage URLs are rejected in regression tests.

Developer-only tests use stubs for deterministic failure coverage; the customer journey and six retained AI results in this report were verified on the production URL with real provider output.

## 16. Release, sync, operation, and remaining acceptance

Final application code tested: bcff63cd2a9fd3eb58e15237796f46744ea4d811. Production deployment: dpl_482iiVsW7J4SoRRpPXPrmP9szs7P. It was READY and assigned to https://besu-customs.vercel.app for the final follow-up. Paid AI requests were performed on 50bcf1b18fccca4e10a8018370cdb685ea1eb2b7; the final typography release reused those same stored images and refreshed preview/export evidence. The release was committed and pushed to main as explicitly requested.

Release sequence: inspect and preserve working state; run the quality gate; commit storage/failure handling; connect production Blob; probe live storage; fix runtime OIDC; run the gate and push; run live AI; fix unsupported transparency; rerun the gate and push; verify READY deployment/CI; execute paid acceptance; retain screenshots, artwork, downloads, and JSON; build/render the English PDF; commit and push the report evidence. The report commit is a documentation/evidence follow-up to the application commit above.

Operating steps: monitor safe structured generation failures; keep OPENAI_API_KEY server-only and billing active; keep Blob connected using OIDC; retrieve order artwork from the durable URL; verify provider/Blob errors before retrying; preserve approved design/roster when checkout fails; use a new backward-compatible deployment to roll back code while retaining the connected artwork store.

| Remaining external acceptance | Completion evidence required |
| --- | --- |
| Shopify receiver and parent origin | Intended theme with exact origin/frame checks, successful cart/add.js then ACK |
| Shopify catalog and commercial pricing | Representative live variants/sizes; atomic kit lines; cart quantity and total verification |
| Verified-order email | Server-only token and SMTP configured; one controlled authorized test after verified-order integration |

Final recommendation: ready to send this live designer evidence to Michael/Bryant, with the external commerce and email checks stated explicitly. Do not describe the full Shopify purchase flow as accepted until the intended store passes those checks.

Evidence references

Repository: https://github.com/enisgjinii/besu-customs
Production: https://besu-customs.vercel.app
CI: https://github.com/enisgjinii/besu-customs/actions/runs/37201701530
Deployment: https://vercel.com/enisenisnisis-projects/besu-customs/482iiVsW7J4SoRRpPXPrmP9szs7P

Supporting files: live-qa-results.json, production-followup.json, live-accepted-state.json, storage-probe.json, asset-readback.json, production-boundaries.json, release-evidence.json, current-tree-security-check.json, evidence screenshots, raw artwork, and sample-exports. Runtime OIDC reference: https://vercel.com/docs/oidc/reference. Fixture contact/roster values are acceptance data.

## 17. Complete production browser checklist

Every row below comes from the retained live run. Timing and live artwork assertions are included with the UI and responsive checks.

| Check | Status | Observed detail |
| --- | --- | --- |
| designer shell renders on the public route | PASS | v18-unified-order |
| product step lists production products and basketball uniform is selected | PASS | 44 products, default "All" |
| product change resets any prior design state | PASS | jersey <-> uniform switch clears concepts |
| product preview visibly changes with each selection (client regression) | PASS | jersey(basketball-jersey) -> spandex(spandex) -> hoodie(hoodie) |
| catalog offers 30+ products with working sport filters | PASS | 35 products, volleyball filter -> 6 |
| brief step accepts the team name and design brief | PASS | team GALACTIC, 256 char brief |
| generating produces four separate AI concept requests | PASS | 4 requests issued |
| four visually distinct concepts are shown together in the Choose step | PASS | 4 cards (4 visible), 4 unique renders |
| no concept is auto-selected and Refine/Roster/Order are locked | PASS | Refine and Order disabled with aria-disabled=true |
| selecting a concept updates the preview, designId and unlocks downstream steps | PASS | Cosmic Energy selected, preview + designId updated, downstream unlocked |
| switching selection swaps cleanly with no stale state | PASS | selection switches both directions without leaking artwork or history |
| natural-language refinement edits the selected render | PASS | history 1, designId preserved, 5 total generation calls |
| colour variation recolours the current design without restarting it | PASS | palette #0A0A0A / #00A3FF / #FFFFFF, garment identity preserved |
| roster supports add, edit, second player and delete | PASS | Bryant #24 XL/XL x2, Carter #8 L/M x1 |
| deleting a roster row removes only that row | PASS | deleted one row, roster now 2 |
| order review captures customer details and validates the order | PASS | BESU / AI Uniform Studio / GPT Image 2 / 01 / Product / 02 / Brief / 03 / Choose / 04 / Refine / 05 / Order / Order / Pr |
| export panel offers PNG, SVG, PDF and ZIP for the current design | PASS | PNG, SVG, PDF, ZIP |
| PNG export renders the current design at the preview's aspect ratio | PASS | 2400x3200 raster from the current render |
| actual PNG/SVG/PDF/ZIP downloads contain the approved artwork and metadata | PASS | 6 files decoded successfully; evidence retained at /var/folders/h8/4998kk_55f7fvl23rz2ssg780000gn/T/besu-exports-gq6Unh |
| Shopify checkout posts a besu:checkout payload carrying the current design | BLOCKED | No checkout message posted; required production parent origin is missing. |
| keyboard focus reaches the concept cards and prompt input | PASS | 44 focusable controls, prompt focusable |
| interactive controls expose labels and state | PASS | 36 buttons and 11 inputs all labelled |
| reduced motion is honoured | PASS | shell renders with prefers-reduced-motion: reduce |
| Desktop (1440x900) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Laptop (1280x800) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Tablet portrait (820x1180) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Tablet landscape (1180x820) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Mobile (390x844) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Mobile 430 (430x932) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Wide desktop (1920x1080) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Small mobile (360x800) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| Mobile 375 (375x812) renders the Choose step correctly | PASS | 4 cards, no overflow, 5 tabs reachable |
| mobile roster form is usable | PASS | 12 inputs, min height 44px, no overflow |
| mobile order step is usable | PASS | no overflow at 390px |
| no uncaught page exceptions | PASS |  |
| no unexpected console errors | PASS |  |
| no failed network requests | PASS |  |
| all six AI operations return real durable artwork | PASS | 6 completed responses |

Final application follow-up after the image-fitted typography fix

| Check | Status |
| --- | --- |
| real concept 1: lettering fits visible torso | PASS |
| real concept 2: lettering fits visible torso | PASS |
| real concept 3: lettering fits visible torso | PASS |
| real concept 4: lettering fits visible torso | PASS |
| unselected real concepts keep downstream steps locked | PASS |
| refined and recolored real master remains authoritative | PASS |
| back shows exact roster lettering with fitted placement | PASS |
| fresh production PNG/SVG/PDF/ZIP downloads retain fitted lettering | PASS |
| desktop 1440x900: fitted real artwork and usable layout | PASS |
| laptop 1280x800: fitted real artwork and usable layout | PASS |
| tablet-portrait 820x1180: fitted real artwork and usable layout | PASS |
| tablet-landscape 1180x820: fitted real artwork and usable layout | PASS |
| mobile 390x844: fitted real artwork and usable layout | PASS |
| mobile-large 430x932: fitted real artwork and usable layout | PASS |
| wide 1920x1080: fitted real artwork and usable layout | PASS |
| mobile-small 360x800: fitted real artwork and usable layout | PASS |
| mobile-375 375x812: fitted real artwork and usable layout | PASS |
| no extra AI charges during artwork recheck | PASS |
| no uncaught exceptions or unexpected browser errors | PASS |

## 18. Complete 35-product catalog matrix

This matrix records the repository configuration validated by the automated catalog tests. These estimated USD unit prices and component handles are not a live Shopify inventory or price audit. Kits require every listed component; accessories use their own preview/typography behavior. Full descriptions and mapping metadata are retained in catalog-acceptance.json.

| Product / sport | Kind / preview | USD | Required Shopify handles |
| --- | --- | --- | --- |
| Basketball Uniform / Basketball | kit / basketball-jersey | 49 | basketball-jersey, half-short |
| Basketball Jersey / Basketball | top / basketball-jersey | 49 | basketball-jersey |
| Basketball Shorts / Basketball | bottom / basketball-shorts | 30 | half-short |
| Shooting Shirt / Basketball | top / sleeved-jersey | 35 | basketball-shirt-short |
| Long-Sleeve Shooting Shirt / Basketball | top / volleyball-long | 35 | basketball-shirt-long |
| Shooting Hoodie / Basketball | top / hoodie | 35 | basketball-shirt-hoodie |
| Long-Sleeve Shooting Top / Basketball | top / volleyball-long | 49 | basketball-top-long |
| Volleyball Uniform / Volleyball | kit / sleeved-jersey | 49 | volleyball-short, volleyball-spandex |
| Volleyball Jersey / Volleyball | top / sleeved-jersey | 35 | volleyball-short |
| Volleyball Long Sleeve / Volleyball | top / volleyball-long | 35 | volleyball-long |
| Volleyball Spandex / Volleyball | bottom / spandex | 35 | volleyball-spandex |
| Volleyball Spandex 4" / Volleyball | bottom / spandex | 35 | volleyball-spandex-4 |
| Volleyball Spandex Alt / Volleyball | bottom / spandex | 35 | volleyball-spandex-alt |
| Soccer Uniform / Soccer | kit / sleeved-jersey | 49 | soccer-vneck, standard-bottom |
| Soccer Jersey / Soccer | top / sleeved-jersey | 35 | soccer-vneck |
| Soccer Crew Jersey / Soccer | top / sleeved-jersey | 35 | soccer-crew |
| Soccer Shorts / Soccer | bottom / basketball-shorts | 30 | standard-bottom |
| Baseball Jersey / Baseball | top / baseball-jersey | 45 | baseball-jersey |
| Baseball Uniform / Baseball | kit / baseball-jersey | 80 | baseball-jersey, long-pants |
| Baseball Cap / Baseball | accessory / cap | 20 | baseball-caps |
| Flag Football Kit / Flag Football | kit / hoodie | 49 | flag-football-hoodie, standard-bottom |
| Flag Football Top / Flag Football | top / hoodie | 35 | flag-football-hoodie |
| Track Tank / Track | top / track-tank | 35 | track-tank |
| Track Short Sleeve / Track | top / sleeved-jersey | 35 | track-short-sleeve |
| Track Crop / Track | top / track-crop | 35 | track-crop |
| Track Compression / Track | top / volleyball-long | 35 | track-compression |
| Track Mid Shorts / Track | bottom / basketball-shorts | 35 | track-mid-shorts |
| Track Split Shorts / Track | bottom / spandex | 35 | track-split-shorts |
| Track Kit / Track | kit / track-tank | 70 | track-tank, track-mid-shorts |
| Team Hoodie / Training | top / hoodie | 45 | hoodie |
| Team Polo / Training | top / polo | 35 | polo-short |
| Long-Sleeve Polo / Training | top / polo | 35 | polo-long |
| Training Pants / Training | bottom / pants | 45 | long-pants |
| Team Backpack / Accessories | accessory / bag | 50 | backpack |
| Team Duffle Bag / Accessories | accessory / bag | 65 | duffle-bag |
