/** Recheck a release with the six retained real AI outputs; never request new AI. */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { launch, createPage, sleep } from "./lib/cdp.mjs";

const BASE = process.argv[2] || "https://besu-customs.vercel.app";
const QUICK = process.argv.includes("--quick");
const PACK = path.resolve(process.env.BESU_QA_OUTPUT_DIR || "docs/client-deliverables/live-production-release-2026-10-04");
const saved = JSON.parse(fs.readFileSync(path.join(PACK, "live-accepted-state.json"), "utf8"));
const live = JSON.parse(fs.readFileSync(path.join(PACK, "live-qa-results.json"), "utf8"));
const session = await launch();
const page = createPage(session);
await page.init();
await page.viewport(1440, 900);
const checks = [];
const screenshot = async name => {
  await sleep(350);
  await page.screenshot(path.join(PACK, "evidence", name));
};
async function check(name, fn) {
  try { const detail = await fn(); checks.push({ name, ok: true, detail }); console.log("PASS",name,detail || ""); }
  catch (error) { checks.push({ name, ok: false, detail: error.message }); console.log("FAIL",name,error.message); }
}
async function restore(patch = {}) {
  await page.goto(BASE);
  await page.evaluate(`localStorage.setItem("besu-direct-ai-designer-v1", ${JSON.stringify(JSON.stringify({ ...saved, state: { ...saved.state, ...patch } }))}); return true;`);
  await page.goto(BASE);
  await page.waitForCondition(`!document.querySelector('[data-artwork-typography-pending="true"]')`, 15000, "artwork typography fitted");
  await sleep(200);
}
async function step(label) { await page.clickText('nav[aria-label="Designer sections"] button',label); await sleep(300); }
const state = () => page.evaluate(`return JSON.parse(localStorage.getItem("besu-direct-ai-designer-v1")).state;`);

for (let i = 0; i < 4; i++) {
  const c = saved.state.concepts[i];
  await restore({ activeStep: "choose", selectedConceptId: c.id, designId: c.designId, artwork: {front:c.assetUrl,back:c.assetUrl}, history:[], colors:c.colors, view:"front" });
  await step("Choose");
  await check(`real concept ${i+1}: lettering fits visible torso`, async () => {
    const result = await page.evaluate(`
      const svg = document.querySelector('#production-canvas svg');
      const node = svg.querySelector('[data-typography-role="teamName"]');
      const box = node.getBBox();
      return {text:node.textContent, x:Number(node.getAttribute('x')), width:box.width, left:box.x, right:box.x+box.width, fontSize:Number(node.getAttribute('font-size')), pending:Boolean(svg.querySelector('[data-artwork-typography-pending="true"]'))};
    `);
    assert.equal(result.text,"GALACTIC");
    assert.equal(result.pending,false);
    assert.ok(result.width < 300 && result.width > 100);
    assert.ok(result.left >= 220 && result.right <= 610);
    return result;
  });
  await screenshot(QUICK ? `local-real-concept-${i+1}-fitted.png` : `live-concept-${i+1}-fitted.png`);
}

if (!QUICK) {
  await restore({activeStep:"choose",selectedConceptId:null,designId:undefined,artwork:{},history:[],roster:[],view:"front"});
  await step("Choose");
  await screenshot("live-03-desktop-four-concepts.png");
  await screenshot("live-04-desktop-concepts-no-selection-locked.png");
  await check("unselected real concepts keep downstream steps locked", async () => {
    const locked = await page.evaluate(`return [...document.querySelectorAll('nav[aria-label="Designer sections"] button')].filter(b=>/Refine|Order/.test(b.innerText)).every(b=>b.disabled||b.getAttribute('aria-disabled')==='true');`);
    assert.equal(locked,true);
  });
  const first = saved.state.concepts[0];
  await restore({activeStep:"choose",artwork:{front:first.assetUrl,back:first.assetUrl},history:[],colors:first.colors,view:"front"});
  await step("Choose"); await screenshot("live-05-desktop-selected-concept.png");
  const refined = live.generationEvidence.find(x=>x.mode === "refine").result;
  await restore({activeStep:"refine",artwork:{front:refined.assetUrl,back:refined.assetUrl},history:saved.state.history.filter(x=>x.mode==='refine'),colors:refined.colors,view:"front"});
  await step("Refine"); await screenshot("live-06-desktop-refinement.png");
  await restore({activeStep:"refine",view:"front"});
  await step("Refine"); await screenshot("live-07-desktop-color-variation.png");
  await check("refined and recolored real master remains authoritative", async () => {
    const s = await state();
    assert.equal(s.artwork.front,saved.state.artwork.front);
    assert.equal(s.artwork.back,saved.state.artwork.back);
    assert.equal(s.selectedConceptId,saved.state.selectedConceptId);
    assert.equal(s.designId,saved.state.designId);
    assert.equal(s.history.length,2);
    assert.equal(s.colors.secondary.toLowerCase(),"#00a3ff");
    return {designId:s.designId,history:s.history.length};
  });
  await page.clickText("button[aria-pressed]","Back",{exact:true}); await sleep(250);
  await check("back shows exact roster lettering with fitted placement", async () => {
    const roles = await page.evaluate(`return [...document.querySelectorAll('#production-canvas [data-typography-role]')].map(n=>({role:n.getAttribute('data-typography-role'),text:n.textContent,x:Number(n.getAttribute('x')),width:n.getBBox().width}));`);
    assert.equal(roles.find(x=>x.role==='playerName').text,"Bryant");
    assert.equal(roles.find(x=>x.role==='number').text,"24");
    assert.equal(roles.some(x=>x.role==='teamName'),false);
    return roles;
  });
  await screenshot("live-desktop-back-fitted.png");
  await page.clickText("button[aria-pressed]","Front",{exact:true});
  await step("Order");
  await page.evaluate(`document.querySelector('aside input[name^="name-"]')?.scrollIntoView({block:'center'}); return true;`);
  await screenshot("live-08-desktop-roster.png");
  await page.evaluate(`document.querySelector('input[autocomplete="name"]')?.scrollIntoView({block:'center'}); return true;`);
  await screenshot("live-09-desktop-order-review.png");
  await page.clickText('aside button',"Export files",{exact:true});
  await screenshot("live-10-desktop-export-options.png");
  await check("fresh production PNG/SVG/PDF/ZIP downloads retain fitted lettering", async () => {
    const directory = path.join(PACK,"sample-exports");
    fs.mkdirSync(directory,{recursive:true});
    for (const file of fs.readdirSync(directory)) {
      if (/\.(png|svg|pdf|zip)$/.test(file)) fs.unlinkSync(path.join(directory,file));
    }
    await session.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:directory});
    for (const format of ["PNG","SVG","PDF","ZIP"]) {
      const before = new Map(fs.readdirSync(directory).map(f=>[f,fs.statSync(path.join(directory,f)).mtimeMs]));
      await page.clickText("aside button",format,{exact:true});
      for (let attempt=0;attempt<120;attempt++) {
        await sleep(250);
        const files=fs.readdirSync(directory);
        if (!files.some(f=>f.endsWith('.crdownload')) && files.some(f=>f.toLowerCase().endsWith('.'+format.toLowerCase())&&fs.statSync(path.join(directory,f)).mtimeMs !== before.get(f))) break;
        if (attempt===119) throw new Error(format+" download did not complete");
      }
    }
    const files=fs.readdirSync(directory);
    const front = files.find(f=>f.endsWith("FRONT.svg"));
    const xml=fs.readFileSync(path.join(directory,front),'utf8');
    assert.ok(xml.includes('GALACTIC'));
    assert.ok(xml.includes('data:image'));
    assert.ok(!xml.includes('data-artwork-typography-pending="true"'));
    const zip=await JSZip.loadAsync(fs.readFileSync(path.join(directory,files.find(f=>f.endsWith('.zip')))));
    const orderFile=Object.keys(zip.files).find(f=>f.endsWith('ORDER.json'));
    const order=JSON.parse(await zip.file(orderFile).async('string'));
    assert.equal(order.designId,saved.state.designId);
    assert.equal(order.roster.reduce((sum,p)=>sum+p.quantity,0),5);
    return {files:files.length,designId:order.designId,quantity:5};
  });
  for (const [id,width,height,mobile] of [['desktop',1440,900,false],['laptop',1280,800,false],['tablet-portrait',820,1180,true],['tablet-landscape',1180,820,true],['mobile',390,844,true],['mobile-large',430,932,true],['wide',1920,1080,false],['mobile-small',360,800,true],['mobile-375',375,812,true]]) {
    await page.viewport(width,height,mobile);
    await restore({activeStep:'choose',view:'front'}); await step('Choose');
    await check(`${id} ${width}x${height}: fitted real artwork and usable layout`,async()=>{
      const result=await page.evaluate(`return {overflow:document.documentElement.scrollWidth-innerWidth,pending:Boolean(document.querySelector('[data-artwork-typography-pending="true"]')),concepts:document.querySelectorAll('[data-concept-card]').length};`);
      assert.ok(result.overflow<=1); assert.equal(result.pending,false); assert.equal(result.concepts,4); return result;
    });
    const names={laptop:'19-laptop-four-concepts', 'tablet-portrait':'11-tablet-four-concepts','tablet-landscape':'20-tablet-landscape-four-concepts',mobile:'14-mobile-four-concepts','mobile-small':'21-mobile-small-four-concepts','mobile-375':'18-mobile-375-four-concepts'};
    if(names[id])await screenshot(`live-${names[id]}.png`);
    if(id==='mobile'||id==='tablet-portrait') await screenshot(id==='mobile'?'live-15-mobile-selected-concept.png':'live-12-tablet-selected-concept.png');
    if(id==='mobile') {
      await step('Order');
      await page.evaluate(`document.querySelector('aside input[name^="name-"]')?.scrollIntoView({block:'center'}); return true;`); await screenshot('live-16-mobile-roster.png');
      await page.evaluate(`document.querySelector('input[autocomplete="name"]')?.scrollIntoView({block:'center'}); return true;`); await screenshot('live-17-mobile-order.png');
    }
  }
  await check("no extra AI charges during artwork recheck",async()=>{assert.equal(page.generationRequests(),0);return "0 generation requests";});
}
await check("no uncaught exceptions or unexpected browser errors",async()=>{
  assert.equal(page.pageExceptions.length,0);
  assert.equal(page.consoleErrors.length,0);
  assert.equal(page.failedRequests.length,0);
});
const result={ranAt:new Date().toISOString(),baseUrl:BASE,mode:'Retained real production GPT Image 2 artwork; zero new AI requests',passed:checks.filter(x=>x.ok).length,failed:checks.filter(x=>!x.ok).length,checks,consoleErrors:page.consoleErrors,failedRequests:page.failedRequests,pageExceptions:page.pageExceptions,generationRequests:page.generationRequests()};
fs.writeFileSync(path.join(PACK,QUICK?'local-typography-followup.json':'production-followup.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({passed:result.passed,failed:result.failed}));
await session.browser.close();
if(result.failed)process.exitCode=1;
