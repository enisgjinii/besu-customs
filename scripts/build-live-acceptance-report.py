"""Build the English acceptance PDF and Markdown from the retained production evidence."""
import json
from io import BytesIO
from pathlib import Path
from html import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, PageBreak
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'docs/client-deliverables/live-production-release-2026-10-04'
OUT = ROOT / 'docs/client-deliverables/final-besu-ai-designer'
FONT = Path('/Users/enisgjini/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pdfjs-dist/standard_fonts')
pdfmetrics.registerFont(TTFont('BESU', str(FONT / 'LiberationSans-Regular.ttf')))
pdfmetrics.registerFont(TTFont('BESUBold', str(FONT / 'LiberationSans-Bold.ttf')))
pdfmetrics.registerFontFamily('BESU', normal='BESU', bold='BESUBold', italic='BESU', boldItalic='BESUBold')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Copy', fontName='BESU', fontSize=10.5, leading=15, spaceAfter=9, textColor=colors.HexColor('#243448')))
styles.add(ParagraphStyle(name='TitleB', fontName='BESUBold', fontSize=28, leading=32, spaceAfter=16, textColor=colors.HexColor('#12263C')))
styles.add(ParagraphStyle(name='HeadB', fontName='BESUBold', fontSize=20, leading=25, spaceAfter=13, textColor=colors.HexColor('#12263C')))
styles.add(ParagraphStyle(name='SubB', fontName='BESUBold', fontSize=12, leading=17, spaceAfter=7, textColor=colors.HexColor('#0D6C8C')))
styles.add(ParagraphStyle(name='CaptionB', fontName='BESU', fontSize=8.5, leading=12, spaceAfter=10, textColor=colors.HexColor('#5A6673')))
styles.add(ParagraphStyle(name='CellB', fontName='BESU', fontSize=8.5, leading=12, textColor=colors.HexColor('#243448')))

qa = json.loads((PACK / 'live-qa-results.json').read_text())
followup = json.loads((PACK / 'production-followup.json').read_text())
release = json.loads((PACK / 'release-evidence.json').read_text())
assets = json.loads((PACK / 'asset-readback.json').read_text())
state = json.loads((PACK / 'live-accepted-state.json').read_text())['state']
boundaries = json.loads((PACK / 'production-boundaries.json').read_text())
ops = qa['generationEvidence']
external_check = 'Shopify checkout posts a besu:checkout payload carrying the current design'
internal_failures = [x for x in qa['checks'] if not x['ok'] and x['name'] != external_check]
status = 'READY PENDING EXTERNAL ACCEPTANCE' if not internal_failures and followup['failed'] == 0 else 'NOT READY'
sha = release['testedCommit']
story, md = [], []
W = 499

def p(text, style='Copy'):
    story.append(Paragraph(escape(text).replace('\n', '<br/>'), styles[style]))
    if style != 'CaptionB': md.append(text + '\n')

def section(number, title):
    if story: story.append(PageBreak())
    story.append(Paragraph(escape(f'{number:02d} / {title}'), styles['HeadB']))
    md.append(f'## {number}. {title}\n')

def table(headers, rows, widths=None):
    data = [[Paragraph(escape(str(x)), styles['CellB']) for x in row] for row in [headers] + rows]
    t = Table(data, colWidths=widths or [W / len(headers)] * len(headers), repeatRows=1, hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#DDECF2')),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F5F7FA')]),
        ('LINEBELOW', (0,0), (-1,0), .7, colors.HexColor('#9BB9C7')),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 8), ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 7), ('BOTTOMPADDING', (0,0), (-1,-1), 7),
    ]))
    story.extend([t, Spacer(1,12)])
    md.append('| ' + ' | '.join(headers) + ' |\n| ' + ' | '.join(['---']*len(headers)) + ' |')
    md.extend('| ' + ' | '.join(str(x).replace('|','/') for x in row) + ' |' for row in rows)
    md.append('')

def document_image(relative):
    # Optimize copies for document delivery; retained PNG evidence is unchanged.
    with PILImage.open(PACK / relative) as source:
        im = source.convert('RGB')
        if relative == 'evidence/01-blob-production-connection.png':
            im = im.crop((263,169,1900,890))
        im.thumbnail((1600,1600), PILImage.Resampling.LANCZOS)
        buffer = BytesIO()
        im.save(buffer,format='JPEG',quality=90,optimize=True)
        buffer.seek(0)
        return buffer, im.size

def image(relative, caption, width=W, max_height=335):
    buffer, (iw,ih) = document_image(relative)
    scale = min(width/iw, max_height/ih)
    story.extend([Image(buffer, width=iw*scale, height=ih*scale, hAlign='CENTER'), Spacer(1,7)])
    p(caption, 'CaptionB')
    md.append(f'![{caption}](../live-production-release-2026-10-04/{relative})\n')

def shot(name, caption, **kwargs): image('evidence/live-' + name, caption, **kwargs)

def pair(files, captions, height=295):
    cells = []
    for file, caption in zip(files, captions):
        buffer, (iw,ih) = document_image(file)
        scale = min(239/iw, height/ih)
        cells.append([Image(buffer, width=iw*scale, height=ih*scale), Spacer(1,6), Paragraph(escape(caption), styles['CaptionB'])])
        md.append(f'![{caption}](../live-production-release-2026-10-04/{file})\n')
    t = Table([cells], colWidths=[249.5,249.5])
    t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'), ('LEFTPADDING',(0,0),(-1,-1),0), ('RIGHTPADDING',(0,0),(-1,-1),8)]))
    story.extend([t, Spacer(1,10)])

story.append(Paragraph('BESU CUSTOMS', styles['TitleB']))
p('AI Uniform Designer\nFinal Production Acceptance Report', 'HeadB')
p('Detailed English release report | 4 October 2026', 'SubB')
p(status, 'SubB')
p('Prepared for Michael Baptiste / Bryant. This report records the real production customer journey, retained artwork, exports, automated checks, fixes, and remaining external acceptance boundaries.')
p(f'Tested application commit: {sha}')
p('Production: https://besu-customs.vercel.app')
shot('03-desktop-four-concepts.png', 'Real production GPT Image 2 concepts. Screenshots and artwork in this report come from the live run; customer details and roster values are acceptance fixtures.', max_height=290)

section(1, 'Executive summary and acceptance boundaries')
p(f'The paid production browser run passed {qa["passed"]} checks; one store-handoff check was blocked by missing external Shopify configuration. Four real concepts, one reference-image refinement, and one recolor returned durable PNG artwork. After the visual typography fix, a fresh production follow-up passed {followup["passed"]} checks with {followup["failed"]} failures using those same six saved images and zero new AI calls.')
p('Commercial release status remains pending external acceptance because the deployed Shopify receiver, live variants/cart pricing, and verified-order email delivery could not be proved against the intended store. The designer and its artwork pipeline are live.')
table(['Boundary','Code','Live result','Status'], [
    ['Quality gate','PASS','GitHub CI and local gate green','PASS'],
    ['GPT Image 2','PASS','4 concepts + refine + recolor; no mock output','PASS'],
    ['Durable artwork','PASS','Blob write, separate reads, edit references','PASS'],
    ['Production browser','PASS',f'{qa["passed"]} core checks + {followup["passed"]} follow-up; store handoff blocked','PASS' if not internal_failures and not followup['failed'] else 'FAIL'],
    ['Shopify receiver contract','PASS','Executed origin/window/strict-ACK tests','PASS - contract'],
    ['Real Shopify receiver/cart','PASS','Historical shop 404; domain redirects','BLOCKED'],
    ['Live variant/pricing sample','PASS','Store not available for acceptance','BLOCKED'],
    ['Order confirmation','PASS','Anonymous production request rejected (403)','BLOCKED - live send'],
], [118,46,245,90])
p('No paid Shopify order was placed. No email was sent to Michael, Bryant, or fixture addresses. Production did not post a checkout payload with the parent origin unconfigured; this safe external boundary remains blocked.')

section(2, 'Production setup, storage, and fixes')
p('Step 1: retain the configured server-only OPENAI_API_KEY for Production and Preview. Confirm availability without displaying its value. Generation remains hard-pinned to gpt-image-2; production mock fallback is prohibited.')
p('Step 2: connect the dedicated public Vercel Blob store besu-designer-artwork to Production and Preview in IAD1. BLOB_STORE_ID identifies the artwork store; managed OIDC supplies write authorization. Artwork URLs are public; contact and roster data are not uploaded to Blob.')
p('Step 3: pass Vercel\'s x-vercel-oidc-token runtime header into storage preflight and upload options. The original environment-only check incorrectly rejected the connected store. Runtime-header and missing-credential regression tests now cover this boundary.')
image('evidence/01-blob-production-connection.png', 'Vercel dashboard: dedicated artwork store connected to the BESU project for Production and Preview using managed OIDC.', max_height=255)
p('Step 4: use an opaque neutral studio background for generation and edits. The live account rejected background=transparent with HTTP 400. The corrected generation, refine, and recolor request bodies are covered by executed route tests.')
p('Step 5: redeploy and verify a real PNG upload before paid AI calls. Production returned HTTP 200, a durable Blob URL, and byte-identical image/png on a separate read. The six AI outputs were independently retrieved again after generation.')
p('Step 6: correct a visual defect revealed by the live artwork. The former 380-unit lettering zone was wider than the generated basketball torso. The overlay now measures neutral-background torso rows per image, centers and fits lettering inside the detected garment, uses conservative fallback bounds, and waits for settled placement before exporting. All four real concepts were rechecked without regenerating them.')
p('Step 7: preserve valid refinement/recolor history on reload. Production replay exposed that sanitization kept the approved master but discarded its version list. A validated history schema now restores safe same-garment versions and the selected preview player; malformed versions, unsafe URLs, stale selection, and mismatched garment versions are discarded independently.')

section(3, 'Product selection and catalog integrity')
p('Step 1: open Product. Choose Basketball Uniform. The selected product owns garment type, preview family, AI description, roster size rules, price estimate, export metadata, and Shopify components.')
p('Step 2: change product and confirm old concepts/artwork are cleared. The live browser exercised basketball jersey, uniform, spandex, and hoodie previews, then returned to the intended uniform. Product selection visibly changed the silhouette.')
p('Step 3: filter by sport. The canonical catalog contains 35 products; the live volleyball filter returned six. Automated catalog validation passed 129 checks across all 35 products, including uniqueness, sizes, pricing, typography, and commerce mapping.')
shot('01-desktop-initial-product.png', 'Production Product step. Canonical products and sport filters are available before generation.', max_height=310)
p('Coverage distinction: all 35 catalog products were validated programmatically. The controlled paid AI scenario generated Basketball Uniform artwork; it did not purchase 35 separate AI scenarios or validate every current Shopify inventory item.')

section(4, 'Brief, exact customer text, and generation')
p('Step 1: enter GALACTIC as the exact team name. Step 2: retain the starting black / blue / white palette (#0D0D0D / #0033A0 / #FFFFFF); the brief requests electric blue cosmic energy. Step 3: enter the following brief. Step 4: press Generate 4 designs and allow the serialized requests to complete progressively. The explicit Electric Blue palette is applied in the recolor step.')
p('Premium black and deep-space basketball uniform with electric blue cosmic energy, subtle moon and comet details, sharp modern panel geometry, professional ecommerce presentation. Keep the chest visually clean for exact application-rendered team typography.')
shot('02-desktop-ai-brief.png', 'Live production brief before the paid generation batch. Customer wording is owned by BESU typography, not model-generated text.', max_height=315)
p('Each request uses gpt-image-2, quality=high, size=1536x1024, PNG output, and an opaque studio board. The provider timeout is 240 seconds, client timeout 270 seconds, and Vercel function budget 300 seconds per request. These are limits, not promised render times.')

section(5, 'Four real concepts and measured timings')
p('Step 1: wait for all four separate concept results. Step 2: compare the art directions. Step 3: select one explicitly; no concept is approved automatically. Refinement, roster, and order stay locked until a valid selection exists.')
table(['Operation','HTTP','Seconds','Production evidence'], [
    [f'{i+1}. {x["mode"]}',x['status'],f'{x["durationSeconds"]:.3f}','mock=false; Blob PNG'] for i,x in enumerate(ops)
], [109,44,65,281])
p(f'The four concept requests used {sum(x["durationSeconds"] for x in ops[:4]):.1f} seconds of request time in total. This is the sum of observed HTTP request durations; the batch includes additional client scheduling and rendering time. Refinement took {ops[4]["durationSeconds"]:.1f} seconds; recolor took {ops[5]["durationSeconds"]:.1f} seconds.')
shot('03-desktop-four-concepts.png', 'All four live concept cards presented together before selection.', max_height=280)
p('All six completed responses returned mock=false, localAsset=false, and inlineAsset=false. No generated result points to the deterministic preview renderer or ephemeral serverless disk.')

section(6, 'Raw production artwork and visual review')
p('These are the actual typography-free provider master boards retrieved from durable storage. Front is on the left and back on the right. Exact team/player text is added later by the application. Review assesses the chosen garment, coherent front/back styling, distinct art directions, clean chest space, and absence of invented writing or sponsor marks.')
pair(['artwork/01-generate.png','artwork/02-generate.png'], ['Concept 1: Cosmic Energy - raw live master.','Concept 2: Velocity Cut - raw live master.'], height=185)
pair(['artwork/03-generate.png','artwork/04-generate.png'], ['Concept 3: Heritage Court - raw live master.','Concept 4: Elite Minimal - raw live master.'], height=185)
p('Visual acceptance is an inspection of this retained sample, not a guarantee that every future model output will have identical placement or aesthetics. Each paying customer still approves their selected design before production.')

section(7, 'Selection, front/back, and exact typography')
p('Step 1: choose Concept 1. The preview, selectedConceptId, and designId update together. Step 2: switch to Concept 2 and back; the current master follows the selection without stale state. Step 3: toggle front and back. Both views crop the same landscape master instantly.')
shot('05-desktop-selected-concept.png', 'Explicitly selected production concept. Application-rendered team typography sits on the front preview.', max_height=310)
p('GALACTIC is exact application-rendered SVG text. Team-name-only changes do not invoke OpenAI. Basketball master boards use measured torso bounds to account for slight model composition shifts; uncertain detection uses conservative canonical bounds. Other product profiles retain their established placement. Preview and export share the same settled SVG lettering. Automated tests cover short/long names, shifted image bounds, safe fallback, front-only team text, and back-only roster name/number.')
p('Player details are deterministic order data, not model lettering. The acceptance roster uses Bryant / 24 and Carter / 8, with per-player sizes and quantities.')

section(8, 'Refinement of the selected design')
p('Step 1: open Refine with the chosen master active. Step 2: submit exactly: Make the cosmic side panels slightly more aggressive while preserving the same garment structure and existing design identity. Step 3: inspect the resulting front and back before continuing.')
shot('06-desktop-refinement.png', 'Live reference-image refinement in the production UI. The selected concept and design ID remain unchanged.', max_height=290)
image('artwork/05-refine.png', 'Actual stored refinement master returned by the OpenAI image edit endpoint.', max_height=180)
p('The route retrieved the previously stored PNG and submitted it as the edit reference. The browser verified a new history version while preserving selectedConceptId and designId. Visual review compares motif placement, jersey/shorts cut, panel structure, and shared design identity against the original.')
p('The final production reload recheck retains both refinement and recolor history entries. It also keeps the selected preview player and current durable master, so a refresh does not silently remove the accepted version lineage.')

section(9, 'Color variation without restarting')
p('Step 1: keep the refined design selected. Step 2: apply black, electric blue, and white. Step 3: run one color variation. Step 4: inspect the result; it must remain in the same concept lineage rather than starting a fresh batch.')
shot('07-desktop-color-variation.png', 'Live recolor applied to the active design, preserving its selection and order identity.', max_height=290)
image('artwork/06-color_variation.png', 'Actual stored recolor master; it was generated through the reference-image edit path.', max_height=180)
p('The client made one recolor request. The result appended a history version; the design ID and selected concept remained stable. The palette is an application-owned configuration and the provider receives the current stored artwork as its reference.')

section(10, 'Roster, quantities, sizes, and price estimate')
p('Step 1: add Bryant, number 24, XL jersey / XL shorts, quantity 2. Step 2: add Carter, number 8, M jersey / M shorts, quantity 3. Step 3: change and delete only the intended row, then confirm the retained rows and total quantity.')
shot('08-desktop-roster.png', 'Production roster editing with real selected artwork and fixture player details.', max_height=315)
p('The acceptance order represents five uniform kits. Both required kit components follow the roster. Deterministic back lettering and player numbers are drawn on the current artwork, separate from the AI master. The UI estimate is USD 49 per kit and USD 245 for five kits; Shopify remains authoritative for actual availability, discounts, and final cart pricing.')
p('Validation rejects invalid product/size combinations and incomplete roster data rather than silently dropping a kit component. A valid kit handoff contains jersey and shorts lines for each player, preserving quantities and per-player properties.')

section(11, 'Order review and customer details')
p('Step 1: open Order. Step 2: review selected product, design, palette, roster, size/quantity totals, and price estimate. Step 3: enter the acceptance customer fixture and notes. Step 4: confirm the order state is valid before exporting or attempting the store handoff.')
shot('09-desktop-order-review.png', 'Live production order review. Contact fields are acceptance fixtures, not proof of a placed or paid Shopify order.', max_height=330)
p('The browser verifies that customer details persist and that the reviewed state retains the selected artwork/design. The export ZIP ORDER.json is checked against the actual approved state, including productId, designId, team name, pricing, and roster count.')
p('Order confirmation email is a separate server-protected step for a verified order integration. Anonymous browser requests cannot send email; production returned 403. Token and SMTP settings were not provisioned for a live test send, and cart acknowledgement alone is not proof of a paid order.')

section(12, 'Actual production exports and production handoff')
p('Step 1: open the export panel. Step 2: download PNG, SVG, PDF, and ZIP. Step 3: open and decode the resulting files rather than accepting a button click as proof. Step 4: compare front/back artwork and exact typography to the preview.')
shot('10-desktop-export-options.png', 'Export controls operating on the real approved production design.', max_height=245)
image('evidence/live-export-pdf-page-1.png', 'Rendered first page of the actual downloaded production PDF, independently opened and inspected.', max_height=190)
p('The browser retained two PNGs, two SVGs, one PDF, and one ZIP. PNG signatures and dimensions were decoded; SVG contains exact team text and embedded artwork; PDF has a valid PDF header; ZIP was opened and ORDER.json was compared to the approved state. The production PDF was rendered for visual inspection.')
p('SVG retains exact overlay text with an embedded raster master. It is not a fully vectorized, editable sewing pattern. These files are approval/production communication assets; technical print preparation and fabrication tolerances remain manufacturer responsibilities.')

section(13, 'Shopify code contract versus live commerce')
p('SHOPIFY CODE CONTRACT: executed module tests validate payload mapping and strict acknowledgement. They reject spoofed origins/windows, non-boolean success values, invalid variants, missing kit components, and timeout paths. The payload sample was built from the real accepted design state; it is not a live store cart.')
table(['Verified contract','Evidence'], [
    ['Selected product determines components','Basketball Uniform resolves jersey + shorts atomically'],
    ['Roster quantities and metadata','Four component lines; quantities 2,2,3,3; design and player properties retained'],
    ['ACK shape','besu:checkout:ack with ok: true; strict origin/source checks'],
    ['Receiver success semantics','Documented receiver ACKs after successful cart/add.js response'],
    ['Failure behavior','No success on invalid mapping; ACK spoof/timeout tests pass'],
], [164,335])
p('LIVE STOREFRONT / CART: BLOCKED. https://c3e270-bf.myshopify.com/cart.js returned 404. https://www.besucustoms.com redirected to https://www.ironstarhelsinki.com/. The intended live theme/receiver and representative variant/pricing sample could not be identified or accepted from these endpoints.')
p('The production iframe harness attempt received no checkout message because NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN is absent. The app intentionally blocks production handoff in that state. This failed external-boundary check is retained in the original live-qa-results.json; it is not hidden or relabeled as a successful ACK.')
p('Required completion: obtain the exact intended HTTPS storefront origin; configure NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN; deploy and verify the documented receiver; perform one non-paid cart test; retrieve cart.js; check component variants, sizes, quantities, metadata, and total; reject a deliberately failing cart response without a success ACK. Do not clear unrelated cart contents.')
p('No live Shopify cart or paid order is claimed in this report. The store must provide actual bundle/discount behavior that matches any advertised estimate.')

section(14, 'Responsive production experience')
p('The same real approved artwork was restored across nine viewport sizes. No second paid concept batch was used solely for responsive checks. The sweep verified readable concept cards, visible prompt/navigation/canvas, and horizontal overflow at each size. Additional mobile checks exercised roster and order controls.')
pair(['evidence/live-14-mobile-four-concepts.png','evidence/live-16-mobile-roster.png'], ['390 x 844: live concepts.','390 x 844: roster workflow.'], height=280)
table(['Viewport','Overflow','Result'], [[x['viewport'],str(x['overflow']) + ' px', 'PASS' if x['overflow'] <= 1 and x['cardsReadable'] and x['promptVisible'] and x['canvasVisible'] else 'FAIL'] for x in qa['responsive']], [240,75,184])

section(15, 'Quality gate, browser health, and security')
p('Commands executed after the production fixes: pnpm lint; pnpm typecheck; pnpm test:designer; pnpm build. All returned exit code 0. The build used Next.js 16.2.11 and generated the production routes successfully. Eight designer verifier scripts cover request construction, catalog/commerce, concept state, validation, reliability, and typography.')
table(['Verification','Result'], [
    ['ESLint scoped designer gate','PASS - zero warnings'],
    ['TypeScript --noEmit','PASS'],
    ['Designer automated verifier chain','PASS - all eight scripts'],
    ['Next.js production build','PASS'],
    ['GitHub Designer quality',release['ciStatus'] + ' - tested application commit'],
    ['Paid production browser',f'{qa["passed"]} passed / 1 external handoff blocked'],
    ['Final production typography/export follow-up',f'{followup["passed"]} passed / {followup["failed"]} failed; zero new AI calls'],
    ['Unexpected browser console errors',str(len(qa['consoleErrors']))],
    ['Uncaught runtime exceptions',str(len(qa['pageExceptions']))],
    ['Unexpected failed network requests',str(len(qa['failedRequests']))],
], [267,232])
p('Practical accessibility checks passed: prompt focus, named buttons/inputs, image alt handling, and reduced-motion rendering. These are scoped spot checks rather than a full WCAG certification.')
p('The current tracked text-file scan found no OpenAI-key, Google OAuth client-secret, Blob-token, or private-key pattern hits. This does not prove historical credential rotation. Secrets were not displayed in the report or copied to the browser bundle. Runtime asset URLs are restricted to the configured Blob origin and generated PNG path; other-store, credential-bearing, query, and unapproved legacy storage URLs are rejected in regression tests.')
p('Developer-only tests use stubs for deterministic failure coverage; the customer journey and six retained AI results in this report were verified on the production URL with real provider output.')

section(16, 'Release, sync, operation, and remaining acceptance')
p(f'Final application code tested: {sha}. Production deployment: {release["deploymentId"]}. It was READY and assigned to https://besu-customs.vercel.app for the final follow-up. Paid AI requests were performed on {release["liveAiCommit"]}; the final typography release reused those same stored images and refreshed preview/export evidence. The release was committed and pushed to main as explicitly requested.')
p('Release sequence: inspect and preserve working state; run the quality gate; commit storage/failure handling; connect production Blob; probe live storage; fix runtime OIDC; run the gate and push; run live AI; fix unsupported transparency; rerun the gate and push; verify READY deployment/CI; execute paid acceptance; retain screenshots, artwork, downloads, and JSON; build/render the English PDF; commit and push the report evidence. The report commit is a documentation/evidence follow-up to the application commit above.')
p('Operating steps: monitor safe structured generation failures; keep OPENAI_API_KEY server-only and billing active; keep Blob connected using OIDC; retrieve order artwork from the durable URL; verify provider/Blob errors before retrying; preserve approved design/roster when checkout fails; use a new backward-compatible deployment to roll back code while retaining the connected artwork store.')
table(['Remaining external acceptance','Completion evidence required'], [
    ['Shopify receiver and parent origin','Intended theme with exact origin/frame checks, successful cart/add.js then ACK'],
    ['Shopify catalog and commercial pricing','Representative live variants/sizes; atomic kit lines; cart quantity and total verification'],
    ['Verified-order email','Server-only token and SMTP configured; one controlled authorized test after verified-order integration'],
], [178,321])
p('Final recommendation: ready to send this live designer evidence to Michael/Bryant, with the external commerce and email checks stated explicitly. Do not describe the full Shopify purchase flow as accepted until the intended store passes those checks.')
p('Evidence references', 'SubB')
p('Repository: https://github.com/enisgjinii/besu-customs\nProduction: https://besu-customs.vercel.app\nCI: ' + release['ciUrl'] + '\nDeployment: https://vercel.com/enisenisnisis-projects/besu-customs/' + release['deploymentId'].replace('dpl_',''))
p('Supporting files: live-qa-results.json, production-followup.json, live-accepted-state.json, storage-probe.json, asset-readback.json, production-boundaries.json, release-evidence.json, current-tree-security-check.json, evidence screenshots, raw artwork, and sample-exports. Runtime OIDC reference: https://vercel.com/docs/oidc/reference. Fixture contact/roster values are acceptance data.')

section(17, 'Complete production browser checklist')
p('Every row below comes from the retained live run. Timing and live artwork assertions are included with the UI and responsive checks.')
table(['Check','Status','Observed detail'], [[x['name'], 'PASS' if x['ok'] else ('BLOCKED' if x['name']==external_check else 'FAIL'), 'No checkout message posted; required production parent origin is missing.' if x['name']==external_check else x.get('detail','')] for x in qa['checks']], [208,56,235])
p('Final application follow-up after the image-fitted typography fix', 'SubB')
table(['Check','Status'], [[x['name'],'PASS' if x['ok'] else 'FAIL'] for x in followup['checks']], [425,74])

section(18, 'Complete 35-product catalog matrix')
p('This matrix records the repository configuration validated by the automated catalog tests. These estimated USD unit prices and component handles are not a live Shopify inventory or price audit. Kits require every listed component; accessories use their own preview/typography behavior. Full descriptions and mapping metadata are retained in catalog-acceptance.json.')
catalog = json.loads((PACK / 'catalog-acceptance.json').read_text())['products']
table(['Product / sport','Kind / preview','USD','Required Shopify handles'], [[x['name']+' / '+x['sport'],x['kind']+' / '+x['previewFamily'], str(x['price']) if x['price'] is not None else 'Unavailable', ', '.join(c['handle'] for c in x['components'])] for x in catalog], [137,125,40,197])

def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor('#CBD8E0'))
    canvas.line(48,43,547,43)
    canvas.setFont('BESU',8)
    canvas.setFillColor(colors.HexColor('#5A6673'))
    canvas.drawString(48,30,'BESU Customs | Live production acceptance | 4 October 2026')
    canvas.drawRightString(547,30,str(doc.page))
    canvas.restoreState()

OUT.mkdir(parents=True, exist_ok=True)
pdf = OUT / 'BESU_FINAL_ACCEPTANCE_REPORT.pdf'
doc = SimpleDocTemplate(str(pdf), pagesize=(595.28,841.89), rightMargin=48,leftMargin=48,topMargin=45,bottomMargin=58,
    title='BESU Customs - Live AI Production Acceptance',author='BESU Customs',subject='Real production verification, release evidence and customer workflow')
doc.build(story,onFirstPage=footer,onLaterPages=footer)
(OUT / 'BESU_FINAL_ACCEPTANCE_REPORT.md').write_text('# BESU Customs\n## AI Uniform Designer - Final Production Acceptance Report\n\n' + '\n'.join(md))
print(json.dumps({'pdf':str(pdf),'markdown':str(OUT/'BESU_FINAL_ACCEPTANCE_REPORT.md'),'status':status}))
