// Builds src/downloads/first-disney-trip-checklist.pdf from scripts/checklist/checklist.html.
// Run from the repo root: node scripts/make-checklist-pdf.mjs
// Needs Playwright with Chromium, and network access for the Google Fonts.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const src = resolve("scripts/checklist/checklist.html");
const out = resolve("src/downloads/first-disney-trip-checklist.pdf");
mkdirSync(resolve("src/downloads"), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(src).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
if (process.argv.includes("--png")) {
  await page.setViewportSize({ width: 816, height: 1056 });
  await page.screenshot({ path: resolve("/tmp/checklist-preview.png"), fullPage: true });
}
await browser.close();
console.log("Wrote", out);
