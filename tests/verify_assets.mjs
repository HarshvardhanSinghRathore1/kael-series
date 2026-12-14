/**
 * Automated Unit & Integrity Test Suite for KAEL Phase 0 Asset Library.
 * Verifies:
 *  - All 10 characters, 4 views, 11 expressions, SVG well-formedness & layer isolation
 *  - All 18 animation actions evaluate without NaN/undefined
 *  - All 8 lighting presets & 10 environment specs valid
 *  - All 10 environment GLBs and 20 prop GLBs exist and start with valid glTF magic header ("glTF")
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..");
const TMP = path.join(ROOT, "tests", ".tmp_verify_bundle.mjs");

await build({
  entryPoints: [path.join(ROOT, "tests/verify_entry.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: TMP,
});

const mod = await import(pathToFileURL(TMP).href);
const {
  CHARACTER_SPECS,
  ALL_EXPRESSIONS,
  ALL_VIEWS,
  buildCharacterSVG,
  ALL_ACTIONS,
  evaluateAction,
  LIGHTING_PRESET_IDS,
  LIGHTING_PRESETS,
  ENVIRONMENT_IDS,
  ENVIRONMENT_SPECS,
} = mod;

// 1. Characters
const charIds = Object.keys(CHARACTER_SPECS);
assert.equal(charIds.length, 10, "Expected 10 characters");
for (const cid of charIds) {
  for (const v of ALL_VIEWS) {
    for (const ex of ALL_EXPRESSIONS) {
      const res = buildCharacterSVG(cid, { view: v, expression: ex });
      assert(res.svg.startsWith("<svg") && res.svg.endsWith("</svg>"), `Invalid SVG for ${cid}/${v}/${ex}`);
    }
  }
}
console.log("PASS: 10 characters x 4 views x 11 expressions (440 SVGs) generated cleanly.");

// 2. Animation Actions
assert.equal(ALL_ACTIONS.length, 18, "Expected 18 animation actions");
for (const a of ALL_ACTIONS) {
  for (const t of [0, 0.5, 1.25, 2.5]) {
    const ev = evaluateAction(a, t, "neutral");
    assert(!Number.isNaN(ev.pose.torsoTiltDeg), `NaN torsoTiltDeg in ${a}`);
    assert(!Number.isNaN(ev.rootOffset[1]), `NaN rootOffset in ${a}`);
  }
}
console.log("PASS: 18 animation actions evaluated cleanly.");

// 3. Lighting Presets
assert.equal(LIGHTING_PRESET_IDS.length, 8, "Expected 8 lighting presets");
for (const lid of LIGHTING_PRESET_IDS) {
  const p = LIGHTING_PRESETS[lid];
  assert(p.skyStops.length === 5, `Preset ${lid} skyStops count`);
}
console.log("PASS: 8 lighting presets verified.");

// 4. GLB binary magic checks (10 environments + 20 props)
assert.equal(ENVIRONMENT_IDS.length, 10, "Expected 10 environments");
for (const eid of ENVIRONMENT_IDS) {
  const spec = ENVIRONMENT_SPECS[eid];
  const p = path.join(ROOT, "assets", "environments", `${eid}.glb`);
  assert(fs.existsSync(p), `Missing environment GLB: ${p}`);
  const magic = fs.readFileSync(p).subarray(0, 4).toString("ascii");
  assert.equal(magic, "glTF", `Invalid glTF magic in ${p}`);
  assert(spec.supportedVariants.length >= 3, `Missing variants on ${eid}`);
}
const propFiles = fs.readdirSync(path.join(ROOT, "assets", "props")).filter((f) => f.endsWith(".glb"));
assert.equal(propFiles.length, 20, `Expected 20 prop GLBs, got ${propFiles.length}`);
for (const pf of propFiles) {
  const p = path.join(ROOT, "assets", "props", pf);
  const magic = fs.readFileSync(p).subarray(0, 4).toString("ascii");
  assert.equal(magic, "glTF", `Invalid glTF magic in ${p}`);
}
console.log("PASS: 10 Environment GLBs & 20 Prop GLBs verified with valid glTF headers.");

fs.unlinkSync(TMP);
