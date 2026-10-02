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

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ passed: results.length - failed.length, failed: failed.length, results }, null, 2));
if (failed.length) process.exit(1);
