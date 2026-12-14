/**
 * Deterministic Remotion Still Renderer for KAEL Stage 6 & 8 QA.
 * Usage: node scripts/render_stills.mjs <CompositionId> <outPrefix> <f1,f2,...> [inputPropsJson]
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(import.meta.dirname, "..");
const TMP_DIR = "D:/remotion-tmp-kael";
fs.mkdirSync(TMP_DIR, { recursive: true });
process.env.TEMP = process.env.TMP = TMP_DIR;

const [compId, outPrefix, framesArg = "0,30,60", inputPropsArg = "{}"] = process.argv.slice(2);
if (!compId || !outPrefix) {
  console.error("Usage: node scripts/render_stills.mjs <CompId> <outPrefix> <f1,f2,...> [jsonProps]");
  process.exit(1);
}

const inputProps = JSON.parse(inputPropsArg);
const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chromiumOptions = { gl: "angle" };

const serveUrl = await bundle({
  entryPoint: path.join(ROOT, "src/index.ts"),
  publicDir: path.join(ROOT, "public"),
});

const composition = await selectComposition({
  serveUrl,
  id: compId,
  inputProps,
  browserExecutable,
  chromiumOptions,
});

for (const frame of framesArg.split(",").map(Number)) {
  const outPath = path.resolve(ROOT, `${outPrefix}${frame}.png`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await renderStill({
    composition,
    serveUrl,
    frame,
    inputProps,
    output: outPath,
    imageFormat: "png",
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog: (l) => {
      if (l.type === "error") console.error("[BrowserError]", l.text.slice(0, 260));
    },
  });
  console.log("Rendered still:", outPath);
}
