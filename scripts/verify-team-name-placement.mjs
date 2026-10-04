#!/usr/bin/env node
/**
 * Team-name verification for the CURRENT 2D designer.
 *
 * The 3D-era `lib/team-text-placement.ts` module is legacy and no longer
 * authoritative: customer typography is owned by `lib/designer/typography.ts`
 * (exact deterministic SVG overlay) plus `lib/designer/brief-parser.ts`
 * (team-name extraction). This script verifies that current contract.
 *
 * Run: node scripts/verify-team-name-placement.mjs
 */
import assert from "node:assert/strict";
import { createLoader } from "./lib/ts-loader.mjs";

const load = createLoader({ stubs: {} });
const typography = load("lib/designer/typography.ts");
const parser = load("lib/designer/brief-parser.ts");

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}

test("team name extracts from Michael-style prompts", () => {
  assert.equal(
    parser.extractTeamName("uniform for a team called the Galactic with space theme", ""),
    "Galactic",
  );
  assert.equal(parser.extractTeamName("change team name to Besu Elite", "OLD"), "Besu Elite");
});

test("team name renders on the FRONT only, never the back", () => {
  assert.deepEqual(typography.allowedTypographyRoles("front"), ["teamName"]);
  assert.ok(!typography.allowedTypographyRoles("back").includes("teamName"));
});

test("every top profile keeps short and long names inside the chest zone", () => {
  for (const profile of ["basketball", "sleeved", "baseball", "hoodie", "polo", "track"]) {
    for (const name of ["BESU", "BESU ELITE", "BESU CUSTOM ATHLETICS", "St. Agnes"]) {
      const placement = typography.getTypographyPlacement("teamName", name, "view", profile);
      assert.ok(placement.text === name.trim(), `${profile}: spelling changed for "${name}"`);
      assert.ok(
        placement.x - placement.bounds.width / 2 >= placement.bounds.x - 1,
        `${profile}: "${name}" escapes the chest zone`,
      );
    }
  }
});

test("back shows player name + number from roster data", () => {
  const name = typography.getTypographyPlacement("playerName", "Bryant", "board", "basketball");
  const number = typography.getTypographyPlacement("number", "24", "board", "basketball");
  assert.equal(name.text, "Bryant");
  assert.equal(number.text, "24");
  assert.ok(name.x > typography.AI_MASTER_BOARD.viewWidth, "back text must sit in the right board half");
});

test("basketball lettering fits the actual live-master torso rather than the board width", () => {
  // Measured safe torso span from the retained 1536x1024 production master.
  for (const role of ["teamName", "playerName", "number"]) {
    const placement = typography.getTypographyPlacement(role, role === "number" ? "999" : "GALACTIC", "view", "basketball");
    assert.ok(placement.bounds.x >= 250);
    assert.ok(placement.bounds.x + placement.bounds.width <= 515);
    assert.equal(placement.x, 384);
  }
  assert.ok(typography.getTypographyPlacement("teamName", "GALACTIC", "view", "basketball").fontSize < 60);
});

test("image-fitted typography follows shifted front and back torsos with safe fallback", () => {
  const width = 1536, height = 1024;
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 250; y < 600; y++) {
    for (const [left, right] of [[300, 560], [1020, 1280]]) {
      for (let x = left; x < right; x++) {
        const at = (y * width + x) * 4;
        pixels[at] = pixels[at + 1] = pixels[at + 2] = 10;
      }
    }
  }
  const measured = typography.measureArtworkTypographyBounds(pixels, width, height);
  const front = typography.getTypographyPlacement("teamName", "GALACTIC", "board", "basketball", measured);
  const back = typography.getTypographyPlacement("number", "999", "board", "basketball", measured);
  assert.equal(front.x, 429.5);
  assert.equal(back.x, 1149.5);
  assert.ok(front.bounds.x > 300 && front.bounds.x + front.bounds.width < 560);
  assert.ok(back.bounds.x > 1020 && back.bounds.x + back.bounds.width < 1280);
  assert.deepEqual(typography.measureArtworkTypographyBounds(new Uint8ClampedArray(width * height * 4).fill(255), width, height), {});
  assert.deepEqual(typography.measureArtworkTypographyBounds(new Uint8ClampedArray(4), 1, 1), {});
});

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ passed: results.length - failed.length, failed: failed.length, results }, null, 2));
if (failed.length) process.exit(1);
