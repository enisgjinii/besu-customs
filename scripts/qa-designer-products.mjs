import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { launch, createPage, sleep } from "./lib/cdp.mjs";
const base = process.argv[2] || "http://localhost:3200";
const session = await launch();
const page = createPage(session);
await page.init();
await page.viewport(390, 844, true);
const results = [];
try {
  for (const product of ["basketball-uniform", "volleyball-jersey-long", "soccer-jersey", "track-crop", "team-backpack"]) {
    await page.goto(base);
    await page.evaluate(`localStorage.removeItem("besu-direct-ai-designer-v1");`);
    await page.goto(base);
    await page.click(`[data-product-card="${product}"]`);
    await page.clickText('nav[aria-label="Designer sections"] button', "Brief");
    await page.waitFor('aside input[name="team"]', 15000);
    await page.type('aside input[name="team"]', "LOS ANGELES ELITE BASKETBALL");
    await page.type('aside textarea', "Premium black orange sportswear with clean geometric side panels");
    await page.click('aside [role="radio"]');
    await page.clickText("aside button", "Generate design");
    await page.waitForCondition('document.querySelector("#production-canvas image")?.getAttribute("href")?.includes("/api/designer/mock")', 30000);
    const stats = await page.evaluate(`
      const state = JSON.parse(localStorage.getItem("besu-direct-ai-designer-v1")).state;
      const team = document.querySelector('#production-canvas [data-typography-role="teamName"]');
      return { productId: state.productId, concept: state.selectedConceptId, artwork: state.artwork.front, team: team?.textContent, box: team ? { width: team.getBBox().width, x: team.getBBox().x } : null, overflow: document.documentElement.scrollWidth > innerWidth + 1 };
    `);
    assert.equal(stats.productId, product);
    assert.ok(stats.concept);
    assert.ok(stats.artwork.includes(`product=${product}`));
    assert.equal(stats.overflow, false);
    if (product === "team-backpack") assert.equal(stats.team, undefined);
    else { assert.equal(stats.team, "LOS ANGELES ELITE BASKETBALL"); assert.ok(stats.box.width <= 410, JSON.stringify(stats.box)); }
    if (product !== "team-backpack") {
      const requestsBeforeText = page.generationRequests();
      await page.clickText('nav[aria-label="Designer sections"] button', "Brief");
      await page.waitFor('aside input[name="team"]', 15000);
      for (const name of ["EAGLES", "ST. AGNES", "LOS ANGELES ELITE BASKETBALL", "W".repeat(60)]) {
        await page.type('aside input[name="team"]', name);
        await sleep(150);
        const fit = await page.evaluate(`const text = document.querySelector('#production-canvas [data-typography-role="teamName"]'); return { text: text?.textContent, width: text?.getBBox().width };`);
        assert.equal(fit.text, name);
        assert.ok(fit.width <= 410, JSON.stringify(fit));
      }
      assert.equal(page.generationRequests(), requestsBeforeText);
    }
    await page.clickText('nav[aria-label="Designer sections"] button', "Order");
    const order = await page.evaluate(`return { overflow: document.documentElement.scrollWidth > innerWidth + 1, text: document.querySelector('aside').innerText };`);
    assert.equal(order.overflow, false);
    if (product === "team-backpack") assert.ok(!order.text.includes("Top size"));
    results.push({ product, ...stats, passed: true });
    console.log(`PASS mobile selected product generation/typography/order: ${product}`);
  }
  assert.equal(page.pageExceptions.length, 0, page.pageExceptions.join("\n"));
  const output = process.env.BESU_QA_OUTPUT_DIR || "docs/client-deliverables/final-besu-ai-designer";
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "product-qa-results.json"), JSON.stringify({ mock: true, results }, null, 2));
} finally { await session.browser.close(); }
