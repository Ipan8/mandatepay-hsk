#!/usr/bin/env node
// Smoke test + demo driver for MandatePay UI.
//  - Opens the UI (served by app/serve.py on :8080, /api proxied to agent :3100)
//  - Records REAL browser video (Playwright video, webm) of the full flow
//  - Screenshots every step into app/screenshots/
//  - Drives a REAL end-to-end testnet flow: offer -> mandate (sign via Agent API,
//    createMandate tx on HSK testnet) -> pay (executePayment tx) -> receipt on-chain.
//  - Logs step timestamps to demo/steps.json for video captioning.
// Usage: node demo-drive.mjs [offerId]   (default: offer-price-monitor)
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.env.MANDATEPAY_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const SHOT = join(ROOT, "app", "screenshots");
const DEMO = join(ROOT, "demo");
mkdirSync(SHOT, { recursive: true });
mkdirSync(DEMO, { recursive: true });
const OFFER = process.argv[2] || "offer-price-monitor";
const URL = process.env.MANDATEPAY_URL || "http://localhost:8080/";

const steps = []; // {name, t, caption}
const t0 = Date.now();
const mark = (name, caption) => {
  const t = (Date.now() - t0) / 1000;
  steps.push({ name, t: +t.toFixed(2), caption });
  console.log(`[${t.toFixed(1)}s] ${name}: ${caption}`);
};

const SPKI = "vJzBYIqDt9LhFHyNKCnJvRaDgzr4rXw7tGXvl9ycxVY="; // derived 2 Dec 2026 from /etc/ssl/certs/hatch-egress-ca.pem (CA rotates; re-derive if RPC fails)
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
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
mark("load", "MandatePay — HSK testnet 133");
await page.waitForFunction(() => {
  const el = document.getElementById("balUsdt");
  return el && el.textContent.trim() !== "…" && !el.textContent.includes("…");
}, undefined, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: join(SHOT, "01-overview.png") });
mark("balances", "Saldo live: tHSK + TEST USDT/USDC wallet agen");

// Offers loaded?
await page.waitForFunction(() => document.querySelectorAll(".offer").length >= 3, undefined, { timeout: 30000 });
await page.click(`.offer[data-id="${OFFER}"]`);
await page.waitForFunction(() => {
  const el = document.getElementById("mandatePreview");
  return el && el.style.display !== "none";
}, undefined, { timeout: 30000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: join(SHOT, "02-offer-preview.png") });
mark("offer", "Pilih offer — preview mandate EIP-712");

// Sign mandate via Agent API (real createMandate tx on testnet)
await page.waitForFunction(() => !document.getElementById("btnSign").disabled, undefined, { timeout: 120000 });
await page.click("#btnSign");
await page.waitForFunction(() => {
  const s = document.getElementById("flowStatus").textContent;
  return s.includes("Mandate aktif") || s.includes("Gagal");
}, undefined, { timeout: 180000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: join(SHOT, "03-mandate-signed.png") });
const signStatus = await page.textContent("#flowStatus");
mark("sign", "Sign mandate EIP-712 — createMandate on-chain");
console.log("sign status:", signStatus);
if (signStatus.includes("Gagal")) throw new Error("sign failed: " + signStatus);

// Pay (real executePayment tx on testnet)
await page.waitForFunction(() => !document.getElementById("btnPay").disabled, undefined, { timeout: 30000 });
await page.click("#btnPay");
await page.waitForFunction(() => {
  const s = document.getElementById("flowStatus").textContent;
  return s.includes("Pembayaran selesai") || s.includes("Gagal");
}, undefined, { timeout: 180000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: join(SHOT, "04-receipt.png") });
const payStatus = await page.textContent("#flowStatus");
mark("pay", "Bayar — executePayment on-chain, receipt terbit");
console.log("pay status:", payStatus);
if (payStatus.includes("Gagal")) throw new Error("pay failed: " + payStatus);

// Mandates + receipts panels (fresh from chain)
await page.evaluate(() => document.getElementById("mandates").scrollIntoView());
await page.waitForTimeout(2500);
await page.screenshot({ path: join(SHOT, "05-mandates.png") });
mark("mandates", "Mandate aktif + pemakaian vs cap harian");
await page.evaluate(() => document.getElementById("receipts").scrollIntoView());
await page.waitForTimeout(2500);
await page.screenshot({ path: join(SHOT, "06-receipts.png") });
mark("receipts", "Receipt on-chain — verifikasi di explorer");
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(800);

const receiptHtml = await page.innerHTML("#receiptCard");
const videoPath = await page.video().path();
await ctx.close();
await browser.close();

writeFileSync(join(DEMO, "steps.json"), JSON.stringify({ offer: OFFER, url: URL, steps, errors }, null, 2));
console.log("VIDEO raw:", videoPath);
console.log("receiptCard:", receiptHtml.replace(/<[^>]+>/g, " ").slice(0, 400));
console.log("JS errors:", errors.length ? errors : "NONE");
console.log("DONE");
