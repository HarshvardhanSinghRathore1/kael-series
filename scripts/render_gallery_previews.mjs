/**
 * Renders verified preview PNGs for all 10 modular 3D environments and all 20 props
 * directly through the live Interactive Asset Gallery (Vite build + Playwright Chrome WebGL).
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const ENVS = [
  "royal_nursery",
  "sun_kingdom_city",
  "throne_room",
  "celebration_courtyard",
  "royal_bedroom",
  "palace_corridor",
  "palace_balcony_stair",
  "secret_passage",
  "battlefield_forest",
  "escape_road_skyline",
];

const PROPS = [
  "prop_royal_cradle",
  "prop_royal_crown",
  "prop_throne",
  "prop_medicine_bottle",
  "prop_ceramic_cup",
  "prop_royal_blanket",
  "prop_table_royal",
  "prop_chair_royal",
  "prop_curtain_drape",
  "prop_chandelier",
  "prop_candle_stand",
  "prop_carpet_royal",
  "prop_book_stack",
  "prop_flower_vase",
  "prop_sun_banner",
  "prop_wooden_cart",
  "prop_royal_carriage",
  "prop_horse",
  "prop_stone_fountain",
  "prop_royal_statue",
];

// Launch vite preview directly via Node on port 4176 and poll until ready
const viteBin = path.join(ROOT, "node_modules/vite/bin/vite.js");
const server = spawn(process.execPath, [viteBin, "preview", "--port", "4176", "--strictPort", "--host", "127.0.0.1"], {
  cwd: ROOT,
  stdio: "ignore",
});

for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch("http://127.0.0.1:4176/");
    if (r.ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 400));
}

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=d3d11", "--enable-webgl"],
});
const page = await browser.newPage({ viewport: { width: 760, height: 1000 } });

const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});

// 1. Capture full interactive gallery UI screenshot first
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto("http://127.0.0.1:4176/?mode=environment&env=royal_nursery", { waitUntil: "networkidle" });
await page.waitForTimeout(3200);
await page.screenshot({ path: path.join(ROOT, "previews", "interactive_gallery_ui.png") });
console.log("Captured interactive_gallery_ui.png");

// 2. Capture each Environment (stageOnly 9:16)
await page.setViewportSize({ width: 540, height: 960 });
for (const env of ENVS) {
  await page.goto(`http://127.0.0.1:4176/?mode=environment&env=${env}&stageOnly=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1900);
  const out = path.join(ROOT, "previews", "environments", `${env}.png`);
  await page.screenshot({ path: out });
  console.log("Captured env:", env);
}

// 3. Capture each Prop turntable (stageOnly)
await page.setViewportSize({ width: 540, height: 720 });
for (const prop of PROPS) {
  const url = encodeURIComponent(`/assets/props/${prop}.glb`);
  await page.goto(`http://127.0.0.1:4176/?mode=prop&prop=${url}&preset=royal_golden_morning&stageOnly=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  const out = path.join(ROOT, "previews", "props", `${prop}.png`);
  await page.screenshot({ path: out });
  console.log("Captured prop:", prop);
}

await browser.close();
server.kill();
console.log("Console/Page errors during gallery render:", errors.length, errors.slice(0, 5));
