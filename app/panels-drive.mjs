#!/usr/bin/env node
// Panels-only recorder: opens the UI, waits until the receipts table renders
// (via event logs, API fallback, or getReceipt fallback), records real video
// of the Mandates + Receipts panels. No new transaction.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.MANDATEPAY_ROOT || "/home/hatch/workspace/hsk-horizon-01";
const SHOT = join(ROOT, "app", "screenshots");
const DEMO = join(ROOT, "demo");
mkdirSync(SHOT, { recursive: true });
const SPKI = "vJzBYIqDt9LhFHyNKCnJvRaDgzr4rXw7tGXvl9ycxVY=";
const browser = await chromium.launch({
  executablePath: "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
  proxy: { server: "http://127.0.0.1:18082", bypass: "localhost,127.0.0.1" },
  args: ["--no-sandbox", `--ignore-certificate-errors-spki-list=${SPKI}`],
});
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  recordVideo: { dir: join(DEMO, "raw"), size: { width: 1280, height: 900 } },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto("http://localhost:8080/", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForFunction(() => {
  const el = document.getElementById("balUsdt");
  return el && el.textContent.trim() !== "…" && !el.textContent.includes("…");
}, undefined, { timeout: 60000 });
await page.evaluate(() => document.getElementById("mandates").scrollIntoView());
await page.waitForTimeout(2000);
await page.screenshot({ path: join(SHOT, "05-mandates.png") });
console.log("mandates shot ok");
await page.evaluate(() => document.getElementById("receipts").scrollIntoView({ block: "start" }));
try {
  await page.waitForFunction(() => !!document.querySelector("#receiptList table"), undefined, { timeout: 120000 });
  console.log("receipts table rendered");
} catch (e) {
  console.log("receipts table TIMEOUT — content:", (await page.textContent("#receiptList")).slice(0, 200));
}
await page.evaluate(() => document.getElementById("receipts").scrollIntoView({ block: "start" }));
await page.waitForTimeout(6000);
await page.screenshot({ path: join(SHOT, "06-receipts.png") });
console.log("receipts status:", await page.textContent("#receiptStatus"));
const videoPath = await page.video().path();
await ctx.close();
await browser.close();
console.log("VIDEO:", videoPath);
console.log("JS pageerrors:", errors.length ? errors : "NONE");
console.log("DONE");
