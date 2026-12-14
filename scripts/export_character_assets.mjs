/**
 * Exports editable SVGs and transparent PNGs for KAEL characters & Sun Emblem
 * using esbuild (bundles TS modules) + Playwright-core + local Chrome.
 * Usage: node scripts/export_character_assets.mjs [charId1,charId2,...]
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TMP_BUNDLE = path.join(ROOT, "scripts", ".tmp_char_bundle.mjs");

// Bundle TS character builder once
await build({
  entryPoints: [path.join(ROOT, "src/characters/svgManhwaBuilder.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: TMP_BUNDLE,
});

const { buildCharacterSVG, wrapSingleLayerSVG, buildTurnaroundSheetSVG, buildExpressionSheetSVG } = await import(
  pathToFileURL(TMP_BUNDLE).href
);

// Also load specs
const TMP_SPECS = path.join(ROOT, "scripts", ".tmp_specs.mjs");
await build({
  entryPoints: [path.join(ROOT, "src/characters/bible.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: TMP_SPECS,
});
const { CHARACTER_SPECS } = await import(pathToFileURL(TMP_SPECS).href);

const argList = process.argv[2]
  ? process.argv[2].split(",").map((s) => s.trim()).filter(Boolean)
  : ["queen", "royal_maid", "kael_baby"];

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  args: ["--no-sandbox", "--disable-gpu-sandbox"],
});
const page = await browser.newPage();

async function renderSvgToPng(svgContent, outPng, width, height, transparent = true) {
  fs.mkdirSync(path.dirname(outPng), { recursive: true });
  await page.setViewportSize({ width, height });
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:transparent;overflow:hidden;">${svgContent}</body></html>`;
  await page.setContent(html, { waitUntil: "load" });
  await page.screenshot({ path: outPng, omitBackground: transparent });
}

// Always export Sun Emblem PNG too
const emblemSvgPath = path.join(ROOT, "assets/references/sun_emblem.svg");
if (fs.existsSync(emblemSvgPath)) {
  const emblemSvg = fs.readFileSync(emblemSvgPath, "utf8");
  await renderSvgToPng(emblemSvg, path.join(ROOT, "assets/references/sun_emblem.png"), 512, 512, true);
  await renderSvgToPng(emblemSvg, path.join(ROOT, "public/assets/sun_emblem.png"), 512, 512, true);
  console.log("Exported sun_emblem.png");
}

for (const charId of argList) {
  const spec = CHARACTER_SPECS[charId];
  if (!spec) {
    console.warn("Unknown character:", charId);
    continue;
  }
  const baseDir = path.join(ROOT, "assets/characters", charId);
  fs.mkdirSync(path.join(baseDir, "views"), { recursive: true });
  fs.mkdirSync(path.join(baseDir, "layers"), { recursive: true });

  // 1. Turnaround sheet
  const turnSvg = buildTurnaroundSheetSVG(charId);
  fs.writeFileSync(path.join(baseDir, "turnaround_sheet.svg"), turnSvg, "utf8");
  await renderSvgToPng(turnSvg, path.join(ROOT, "previews/characters", `${charId}_turnaround.png`), 1920, 1080, false);

  // 2. Expression sheet
  const exprSvg = buildExpressionSheetSVG(charId);
  fs.writeFileSync(path.join(baseDir, "expression_sheet.svg"), exprSvg, "utf8");
  await renderSvgToPng(exprSvg, path.join(ROOT, "previews/characters", `${charId}_expressions.png`), 1920, 1080, false);

  // 3. Individual views (front, three_quarter, side, rear) as editable SVGs + transparent PNGs (and sync to public/assets)
  const pubViewsDir = path.join(ROOT, "public/assets/characters", charId, "views");
  fs.mkdirSync(pubViewsDir, { recursive: true });
  for (const view of ["front", "three_quarter", "side", "rear"]) {
    const built = buildCharacterSVG(charId, { view, expression: "neutral", cradleMode: false }, `${charId}_${view}`);
    fs.writeFileSync(path.join(baseDir, "views", `${view}.svg`), built.svg, "utf8");
    fs.writeFileSync(path.join(pubViewsDir, `${view}.svg`), built.svg, "utf8");
    await renderSvgToPng(built.svg, path.join(baseDir, "views", `${view}.png`), built.width, built.height, true);
    fs.copyFileSync(path.join(baseDir, "views", `${view}.png`), path.join(pubViewsDir, `${view}.png`));
  }

  // 4. Separate layers for 3/4 default pose (for major characters)
  if (spec.isMajor) {
    const built = buildCharacterSVG(charId, { view: "three_quarter", expression: "neutral" }, charId);
    for (const [layerId, markup] of Object.entries(built.layers)) {
      if (!markup.trim()) continue;
      const layerSvg = wrapSingleLayerSVG(charId, layerId, markup);
      fs.writeFileSync(path.join(baseDir, "layers", `${layerId}.svg`), layerSvg, "utf8");
      await renderSvgToPng(layerSvg, path.join(baseDir, "layers", `${layerId}.png`), built.width, built.height, true);
    }
  }

  console.log(`Exported character assets for ${charId}`);
}

await browser.close();
fs.unlinkSync(TMP_BUNDLE);
fs.unlinkSync(TMP_SPECS);
