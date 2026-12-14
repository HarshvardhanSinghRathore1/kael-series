/**
 * Renders all 6 Remotion Technical Animation Tests as actual 720x1280 @ 30 FPS MP4 videos,
 * plus extracts beginning/middle/ending QA stills and 1080x1920 high-res quality checks.
 * Usage: node scripts/render_tests.mjs [TestFilter]
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(import.meta.dirname, "..");
const TMP_DIR = "D:/remotion-tmp-kael";
fs.mkdirSync(TMP_DIR, { recursive: true });
process.env.TEMP = process.env.TMP = TMP_DIR;

const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chromiumOptions = { gl: "angle" };

const TESTS = [
  { id: "TechTest1-QueenHoldingKael", out: "previews/tests/test1_queen_holding_kael.mp4", checkFrames: [0, 75, 149] },
  { id: "TechTest2-MaidHappinessToFear", out: "previews/tests/test2_maid_happiness_to_fear.mp4", checkFrames: [0, 75, 149] },
  { id: "TechTest3-CommanderCorridor", out: "previews/tests/test3_commander_corridor.mp4", checkFrames: [0, 75, 149] },
  { id: "TechTest4-SunKingdomFlythrough", out: "previews/tests/test4_sun_kingdom_flythrough.mp4", checkFrames: [0, 120, 239] },
  { id: "TechTest5-LightingComparison", out: "previews/tests/test5_eight_lighting_presets.mp4", checkFrames: [10, 100, 220] },
  { id: "TechTest6-KaelSupernaturalShadow", out: "previews/tests/test6_kael_supernatural_shadow.mp4", checkFrames: [0, 75, 149] },
];

const args = process.argv.slice(2);
const stillsOnly = args.includes("--stills-only");
const skipExisting = args.includes("--skip-existing");
const filterArg = (args.find((a) => !a.startsWith("--")) ?? "").toLowerCase();
const selected = TESTS.filter((t) => !filterArg || t.id.toLowerCase().includes(filterArg));

const perfPath = path.join(ROOT, "previews/tests/render_performance.json");
const perfMap = new Map();
if (fs.existsSync(perfPath)) {
  try {
    for (const row of JSON.parse(fs.readFileSync(perfPath, "utf8"))) {
      perfMap.set(row.id, row);
    }
  } catch {}
}

const serveUrl = await bundle({
  entryPoint: path.join(ROOT, "src/index.ts"),
  publicDir: path.join(ROOT, "public"),
});

for (const test of selected) {
  const composition = await selectComposition({
    serveUrl,
    id: test.id,
    browserExecutable,
    chromiumOptions,
  });

  const outMp4 = path.resolve(ROOT, test.out);
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const alreadyValid = skipExisting && fs.existsSync(outMp4) && fs.statSync(outMp4).size > 20000;
  if (!stillsOnly && !alreadyValid) {
    const t0 = Date.now();
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf: 18,
      concurrency: 2,
      outputLocation: outMp4,
      browserExecutable,
      chromiumOptions,
      timeoutInMilliseconds: 360000,
      onBrowserLog: (l) => {
        if (l.type === "error") console.error(`[${test.id} BrowserError]`, l.text.slice(0, 260));
      },
    });
    const elapsedSec = (Date.now() - t0) / 1000;
    const fpsEff = (composition.durationInFrames / elapsedSec).toFixed(2);
    console.log(`Rendered MP4: ${test.out} (${composition.durationInFrames} frames in ${elapsedSec.toFixed(1)}s, ${fpsEff} fps)`);
    perfMap.set(test.id, {
      id: test.id,
      out: test.out,
      frames: composition.durationInFrames,
      elapsedSec: Number(elapsedSec.toFixed(2)),
      effectiveFps: Number(fpsEff),
    });
    fs.writeFileSync(perfPath, JSON.stringify(TESTS.map((t) => perfMap.get(t.id)).filter(Boolean), null, 2));
  } else {
    console.log(`Reusing existing MP4 for stills: ${test.out}`);
  }

  // Capture start / mid (1080x1920) / end stills using a single persistent Chromium instance
  const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  try {
    for (let i = 0; i < test.checkFrames.length; i++) {
      const f = test.checkFrames[i];
      const tag = i === 0 ? "start" : i === 1 ? "mid" : "end";
      const stillPath = path.resolve(ROOT, `previews/tests/frames/${test.id}_${tag}_f${f}.png`);
      fs.mkdirSync(path.dirname(stillPath), { recursive: true });
      await renderStill({
        composition,
        serveUrl,
        frame: f,
        output: stillPath,
        imageFormat: "png",
        scale: i === 1 ? 1.5 : 1.0, // 1.5x of 720x1280 = 1080x1920 high-res check on mid frame!
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
      });
    }
    console.log(`Captured QA frames for ${test.id}`);
  } finally {
    await browser.close({ silent: true });
  }
}

console.log("All selected MP4 technical tests complete.");
