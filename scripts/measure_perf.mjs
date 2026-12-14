/**
 * Measures real Three.js WebGL telemetry (draw calls, triangles, geometries, textures,
 * character LRU cache utilization, and Chromium JS heap) against the production build.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const viteBin = path.join(ROOT, "node_modules/vite/bin/vite.js");

const server = spawn(process.execPath, [viteBin, "preview", "--port", "4178", "--strictPort", "--host", "127.0.0.1"], {
  cwd: ROOT,
  stdio: "ignore",
});

for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch("http://127.0.0.1:4178/");
    if (r.ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 250));
}

const browser = await chromium.launch({
  executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  headless: true,
  args: ["--use-gl=angle", "--use-angle=d3d11", "--enable-webgl", "--ignore-gpu-blocklist"],
});

const samples = [
  { name: "royal_nursery_queen", query: "?stageOnly=1&mode=environment&env=royal_nursery&char=queen&action=holding_baby&lighting=soft_royal_interior" },
  { name: "palace_corridor_commander", query: "?stageOnly=1&mode=environment&env=palace_corridor&char=royal_commander&action=walking&lighting=dramatic_sunset" },
  { name: "sun_kingdom_city", query: "?stageOnly=1&mode=environment&env=sun_kingdom_city&char=queen&action=holding_baby&lighting=royal_golden_morning" },
  { name: "throne_room_queen", query: "?stageOnly=1&mode=environment&env=throne_room&char=queen&action=idle_breathing&lighting=celebration_daylight" },
];

const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  let errors = 0;
  page.on("pageerror", () => errors++);

  for (const s of samples) {
    await page.goto(`http://127.0.0.1:4178/${s.query}`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__KAEL_TELEMETRY), { timeout: 20000 });
    await page.waitForTimeout(1600);
    const data = await page.evaluate(() => {
      const m = performance.memory;
      return {
        telemetry: window.__KAEL_TELEMETRY,
        jsHeapUsedMB: m ? Number((m.usedJSHeapSize / (1024 * 1024)).toFixed(1)) : null,
        jsHeapTotalMB: m ? Number((m.totalJSHeapSize / (1024 * 1024)).toFixed(1)) : null,
      };
    });
    results.push({ scene: s.name, errors, ...data });
  }
} finally {
  await browser.close();
  server.kill();
}

const outPath = path.join(ROOT, "previews/phase-0.6/performance/webgl_scene_stats.json");
fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
console.log("Saved WebGL telemetry to", outPath);
console.log(JSON.stringify(results, null, 2));
