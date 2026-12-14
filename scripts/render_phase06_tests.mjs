/**
 * Renders all 8 Phase 0.6 Mandatory Technical Animation Tests (720x1280 @ 30 FPS H.264 MP4),
 * extracts regular-interval QA stills + 1080x1920 high-res quality check frames,
 * and records real rendering performance metrics into previews/phase-0.6/performance/phase06_performance.json.
 * Usage: node scripts/render_phase06_tests.mjs [Filter1,Filter2,...] [--skip-existing]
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
  { id: "Phase06-Test01-QueenAndKael", out: "previews/phase-0.6/animations/test01_queen_and_kael.mp4", checkFrames: [0, 45, 90, 135, 179] },
  { id: "Phase06-Test02-MaidEmotionalActing", out: "previews/phase-0.6/animations/test02_maid_emotional_acting.mp4", checkFrames: [0, 36, 72, 114, 179] },
  { id: "Phase06-Test03-CommanderWalking", out: "previews/phase-0.6/animations/test03_commander_walking.mp4", checkFrames: [0, 45, 90, 135, 179] },
  { id: "Phase06-Test04-CharacterHandover", out: "previews/phase-0.6/animations/test04_character_handover.mp4", checkFrames: [0, 60, 120, 180, 239] },
  { id: "Phase06-Test05-SunKingdom", out: "previews/phase-0.6/animations/test05_sun_kingdom.mp4", checkFrames: [0, 60, 120, 180, 239] },
  { id: "Phase06-Test06-CinematicLighting", out: "previews/phase-0.6/animations/test06_cinematic_lighting.mp4", checkFrames: [20, 60, 100, 140, 220] },
  { id: "Phase06-Test07-SupernaturalAwakening", out: "previews/phase-0.6/animations/test07_supernatural_awakening.mp4", checkFrames: [0, 45, 90, 135, 179] },
  { id: "Phase06-Test08-CharacterTurnaround", out: "previews/phase-0.6/animations/test08_character_turnaround.mp4", checkFrames: [0, 60, 120, 180, 225] },
];

const args = process.argv.slice(2);
const skipExisting = args.includes("--skip-existing");
const stillsOnly = args.includes("--stills-only");
const rawFilter = args.find((a) => !a.startsWith("--")) ?? "";
const filterTokens = rawFilter
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const selected = TESTS.filter((t) => filterTokens.length === 0 || filterTokens.some((tok) => t.id.toLowerCase().includes(tok)));

const perfPath = path.join(ROOT, "previews/phase-0.6/performance/phase06_performance.json");
fs.mkdirSync(path.dirname(perfPath), { recursive: true });
const perfMap = new Map();
if (fs.existsSync(perfPath)) {
  try {
    for (const row of JSON.parse(fs.readFileSync(perfPath, "utf8"))) perfMap.set(row.id, row);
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
    let browserErrors = 0;
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf: 18,
      concurrency: 2,
      outputLocation: outMp4,
      browserExecutable,
      chromiumOptions,
      timeoutInMilliseconds: 420000,
      onBrowserLog: (l) => {
        if (l.type === "error") {
          browserErrors++;
          console.error(`[${test.id} BrowserError]`, l.text.slice(0, 220));
        }
      },
    });
    const elapsedSec = (Date.now() - t0) / 1000;
    const fpsEff = Number((composition.durationInFrames / elapsedSec).toFixed(2));
    const avgFrameMs = Number(((elapsedSec * 1000) / composition.durationInFrames).toFixed(1));
    console.log(`Rendered MP4: ${test.out} (${composition.durationInFrames}f in ${elapsedSec.toFixed(1)}s, ${fpsEff} fps, ${avgFrameMs} ms/frame)`);
    perfMap.set(test.id, {
      id: test.id,
      out: test.out,
      frames: composition.durationInFrames,
      elapsedSec: Number(elapsedSec.toFixed(2)),
      effectiveFps: fpsEff,
      avgFrameMs,
      browserErrors,
      sizeBytes: fs.statSync(outMp4).size,
    });
    fs.writeFileSync(perfPath, JSON.stringify(TESTS.map((t) => perfMap.get(t.id)).filter(Boolean), null, 2));
  }

  // Capture regular-interval stills + 1080x1920 high-res mid check frame via one persistent Chromium browser
  const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  try {
    for (let i = 0; i < test.checkFrames.length; i++) {
      const f = test.checkFrames[i];
      const isMidHighRes = i === Math.floor(test.checkFrames.length / 2);
      const stillPath = path.resolve(
        ROOT,
        `previews/phase-0.6/contact-sheets/frames/${test.id}_f${String(f).padStart(3, "0")}${isMidHighRes ? "_1080p" : ""}.png`
      );
      fs.mkdirSync(path.dirname(stillPath), { recursive: true });
      await renderStill({
        composition,
        serveUrl,
        frame: f,
        output: stillPath,
        imageFormat: "png",
        scale: isMidHighRes ? 1.5 : 1.0,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
      });
    }
    console.log(`Captured ${test.checkFrames.length} QA frames for ${test.id}`);
  } finally {
    await browser.close({ silent: true });
  }
}

console.log("Phase 0.6 MP4 & QA frame batch complete.");
