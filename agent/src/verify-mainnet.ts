// Verify the ALREADY-executed mainnet demo payment (no new txs, no new USDT).
// Run: npx tsx src/verify-mainnet.ts — writes data/e2e-result-mainnet-2026-12-02.json
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createPublicClient, decodeAbiParameters, defineChain, http, type Hex } from "viem";
import { ERC20_ABI, MANDATE_PAY_ABI } from "./config.js";
import { computeReceiptId } from "./receipts.js";

const CHAIN_ID = 177;
const RPC_URL = "https://mainnet.hsk.xyz";
const MANDATE_PAY = "0x80B416d32fD4A70161eeE887ac9bDAD43D93849b" as const;
const USDT = "0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029" as const;
const AGENT = "0xa9cB01C54930511202fd75734bcdDe8FbE9B2453";
const CREATE_TX = "0x1c7f9e2e8fd1fe76bd4fa2fcead47b8ec98a8e9411b7c705a603cb7740c36776";
const APPROVE_TX = "0x3ae1a2b8839c5d2b0223ee0aeac3635a9261c44c5ab37478c6d72c6ebab77c5f";
const PAY_TX = "0xb222c1d47e6e46cdd2a9845d1239ea1296cac8e511cb81104ddcf52072746a40";
const MANDATE_ID = "0xd0dcf7b29e2d4b0593a7aeeaee9693f96963a286b66b3ba37890ec44f5e05109";

const hskMainnet = defineChain({
  id: 177, name: "HSK Chain",
  nativeCurrency: { name: "HSK", symbol: "HSK", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: "HSK Blockscout", url: "https://hsk.blockscout.com" } },
});

async function main() {
  const client = createPublicClient({ chain: hskMainnet, transport: http(RPC_URL) });
  const payReceipt = await client.waitForTransactionReceipt({ hash: PAY_TX as Hex });
  if (payReceipt.status !== "success") throw new Error("pay tx not success");
  const block = await client.getBlock({ blockNumber: payReceipt.blockNumber });
  const payLog = payReceipt.logs.find(
    (l) => l.address.toLowerCase() === MANDATE_PAY.toLowerCase() && l.topics.length >= 4,
  );
  if (!payLog) throw new Error("no PaymentExecuted log");
  const logMandateId = payLog.topics[1] as Hex;
  const logPayer = ("0x" + (payLog.topics[2] as string).slice(-40)) as `0x${string}`;
  const logPayee = ("0x" + (payLog.topics[3] as string).slice(-40)) as `0x${string}`;
  const [logToken, logAmount] = decodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }, { type: "uint256" }], payLog.data,
  ) as [`0x${string}`, bigint, bigint];
  const receiptId = computeReceiptId(logMandateId, logPayer, logPayee, logToken, logAmount, block.timestamp, 0n);
  const r = (await client.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "getReceipt", args: [receiptId],
  })) as { mandateId: Hex; payer: `0x${string}`; payee: `0x${string}`; token: `0x${string}`; amount: bigint; timestamp: bigint };
  const record = {
    mandateId: r.mandateId, payer: r.payer, payee: r.payee, token: r.token,
    amount: r.amount.toString(), timestamp: r.timestamp.toString(),
  };
  console.log(`ReceiptId: ${receiptId}`);
  console.log(`Receipt on-chain: ${JSON.stringify(record)}`);
  const ok =
    record.mandateId.toLowerCase() === MANDATE_ID.toLowerCase() &&
    record.payer.toLowerCase() === AGENT.toLowerCase() &&
    record.payee.toLowerCase() === "0x000000000000000000000000000000000000cafe" &&
    record.amount === "1000000";
  if (!ok) throw new Error("receipt verification FAILED");
  const active = await client.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "isMandateActive", args: [MANDATE_ID as Hex],
  });
  const spent = await client.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "spentTodayAmount", args: [MANDATE_ID as Hex],
  });
  const usdtAfter = (await client.readContract({
    address: USDT, abi: ERC20_ABI, functionName: "balanceOf", args: [AGENT as `0x${string}`],
  })) as bigint;
  const hskAfter = await client.getBalance({ address: AGENT as `0x${string}` });
  console.log(`Mandate active: ${active}; spentToday: ${spent}`);
  console.log(`Balances after: HSK=${hskAfter} USDT=${usdtAfter}`);
  const out = {
    date: new Date().toISOString(), chainId: CHAIN_ID, offerId: "offer-market-research",
    mandateId: MANDATE_ID,
    mandate: {
      payer: AGENT, payee: "0x000000000000000000000000000000000000cafe", token: USDT,
      maxPerTx: "10000000", dailyCap: "50000000",
      expiry: "7d-from-2026-12-02", nonce: "1", salt: "keccak256(hsk-agent-e2e-mainnet-2026-12-02)",
    },
    createTx: CREATE_TX, approveTx: APPROVE_TX, payTx: PAY_TX,
    payBlock: payReceipt.blockNumber.toString(), receiptId,
    receipt: record,
    explorerPayTx: `https://hsk.blockscout.com/tx/${PAY_TX}`,
    balancesBefore: { hsk: "30547977596990577560", usdt: "1122350" },
    balancesAfter: { hsk: hskAfter.toString(), usdt: usdtAfter.toString() },
  };
  const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "e2e-result-mainnet-2026-12-02.json"), JSON.stringify(out, null, 2));
  console.log("\nMAINNET E2E DEMO VERIFIED — receipt matches on-chain. Result saved.");
}

main().catch((e) => { console.error("VERIFY FAILED:", e?.message ?? e); process.exit(1); });
