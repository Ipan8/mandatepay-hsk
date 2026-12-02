// E2E LIVE TEST on HSK testnet (chain 133) — real txs, testnet funds only.
// Flow: offer -> mandate -> sign -> verify -> createMandate -> approve ->
//       executePayment -> receipt verified on-chain via getReceipt.
// Fresh params (do NOT reuse the 25 Nov test): create nonce 2,
// salt = keccak256("hsk-agent-e2e-2026-12-02"). Payment: 1 TEST USDT
// (1_000_000, 6 decimals) to payee 0xCAFE, payment nonce 0.
// Run: npm run e2e   — writes data/e2e-result-2026-12-02.json (no secrets).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { keccak256, toHex } from "viem";
import { TEST_USDT } from "./config.js";
import { HspCompatibleGateway } from "./hsp.js";
import { buildMandate, mandateIdOf } from "./mandate.js";
import { getOffer } from "./offers.js";
import { getReceiptByTxHash, makePublicClient } from "./receipts.js";
import { loadAgentAccount } from "./wallet.js";

async function main() {
  const account = loadAgentAccount();
  const gateway = new HspCompatibleGateway(account);
  const client = makePublicClient();
  const offer = getOffer("offer-market-research")!;
  console.log(`Offer: ${offer.id} — ${offer.title} (${offer.priceDisplay}), payee ${offer.payee}`);

  const before = await gateway.balances();
  console.log(`Balances before: tHSK=${before.tHSK} TEST_USDT=${before.testUSDT} TEST_USDC=${before.testUSDC}`);

  const mandate = buildMandate({
    payer: account.address,
    payee: offer.payee,
    token: TEST_USDT,
    maxPerTx: 10_000_000n, // 10 USDT
    dailyCap: 50_000_000n, // 50 USDT/day
    expirySecondsFromNow: 7 * 24 * 3600,
    nonce: 2n, // fresh — 25 Nov test used nonce 1
    salt: keccak256(toHex("hsk-agent-e2e-2026-12-02")),
  });
  const mandateId = mandateIdOf(mandate);
  console.log(`MandateId: ${mandateId}`);

  const result = await gateway.payForOffer(mandate, 1_000_000n, 0n);
  console.log(`createMandate tx: ${result.createTx}`);
  console.log(`approve tx: ${result.approveTx}`);
  console.log(`executePayment tx: ${result.payTx} (block ${result.receipt.blockNumber}, status ${result.receipt.status})`);

  const resolved = await getReceiptByTxHash(client, result.payTx, 0n);
  console.log(`ReceiptId: ${resolved.receiptId}`);
  console.log(`Receipt on-chain: ${JSON.stringify(resolved.record)}`);

  const ok =
    resolved.record.mandateId.toLowerCase() === mandateId.toLowerCase() &&
    resolved.record.payer.toLowerCase() === account.address.toLowerCase() &&
    resolved.record.payee.toLowerCase() === offer.payee.toLowerCase() &&
    resolved.record.amount === "1000000";
  if (!ok) throw new Error("receipt verification FAILED — fields do not match the mandate/payment");

  const active = await client.readContract({
    address: (await import("./config.js")).MANDATE_PAY,
    abi: (await import("./config.js")).MANDATE_PAY_ABI,
    functionName: "isMandateActive",
    args: [mandateId],
  });
  const spent = await client.readContract({
    address: (await import("./config.js")).MANDATE_PAY,
    abi: (await import("./config.js")).MANDATE_PAY_ABI,
    functionName: "spentTodayAmount",
    args: [mandateId],
  });
  const after = await gateway.balances();
  console.log(`Mandate active: ${active}; spentToday: ${spent}`);
  console.log(`Balances after: tHSK=${after.tHSK} TEST_USDT=${after.testUSDT}`);

  const out = {
    date: new Date().toISOString(),
    chainId: 133,
    offerId: offer.id,
    mandateId,
    mandate: {
      payer: mandate.payer, payee: mandate.payee, token: mandate.token,
      maxPerTx: mandate.maxPerTx.toString(), dailyCap: mandate.dailyCap.toString(),
      expiry: mandate.expiry.toString(), nonce: mandate.nonce.toString(), salt: mandate.salt,
    },
    createTx: result.createTx,
    approveTx: result.approveTx,
    payTx: result.payTx,
    payBlock: result.receipt.blockNumber.toString(),
    receiptId: resolved.receiptId,
    receipt: resolved.record,
    explorerPayTx: `https://testnet-explorer.hskchain.net/tx/${result.payTx}`,
    balancesBefore: before,
    balancesAfter: after,
  };
  const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "e2e-result-2026-12-02.json"), JSON.stringify(out, null, 2));
  console.log("\nE2E LIVE TEST PASSED — receipt verified on-chain. Result saved to data/e2e-result-2026-12-02.json");
}

main().catch((e) => {
  console.error("E2E FAILED:", e?.shortMessage ?? e?.message ?? e);
  process.exit(1);
});
