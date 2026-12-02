// E2E LIVE DEMO on HSK MAINNET (chain 177) — real txs, real USDT (1.00).
// Flow: offer -> mandate -> sign -> verify -> createMandate -> approve ->
//       executePayment -> receipt verified on-chain via getReceipt.
// Mirrors src/e2e.ts (testnet) but with mainnet constants + its own EIP-712
// domain (chainId 177, mainnet MandatePay). Fresh params: create nonce 1,
// salt = keccak256("hsk-agent-e2e-mainnet-2026-12-02"). Payment: 1 USDT
// (1_000_000, 6 decimals) to payee 0xCAFE, payment nonce 0.
// Run: npx tsx src/e2e-mainnet.ts — writes data/e2e-result-mainnet-2026-12-02.json (no secrets).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  keccak256,
  recoverTypedDataAddress,
  toHex,
  type Hex,
} from "viem";
import { ERC20_ABI, MANDATE_PAY_ABI } from "./config.js";
import { buildMandate, mandateIdOf, MANDATE_TYPES, PAYMENT_TYPES } from "./mandate.js";
import { computeReceiptId } from "./receipts.js";
import { loadAgentAccount } from "./wallet.js";

const CHAIN_ID = 177;
const RPC_URL = "https://mainnet.hsk.xyz";
const MANDATE_PAY = "0x80B416d32fD4A70161eeE887ac9bDAD43D93849b" as const;
const USDT = "0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029" as const;
const EXPLORER_TX = "https://hsk.blockscout.com/tx/";

const hskMainnet = defineChain({
  id: 177,
  name: "HSK Chain",
  nativeCurrency: { name: "HSK", symbol: "HSK", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: "HSK Blockscout", url: "https://hsk.blockscout.com" } },
});

const DOMAIN = {
  name: "MandatePay",
  version: "1",
  chainId: CHAIN_ID,
  verifyingContract: MANDATE_PAY,
} as const;

async function main() {
  const account = loadAgentAccount();
  const publicClient = createPublicClient({ chain: hskMainnet, transport: http(RPC_URL) });
  const walletClient = createWalletClient({ account, chain: hskMainnet, transport: http(RPC_URL) });

  // 0. Sanity: on-chain DOMAIN_SEPARATOR must match our mainnet domain.
  const onChainSep = (await publicClient.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "DOMAIN_SEPARATOR",
  })) as Hex;
  const { computeDomainSeparator } = await import("./mandate.js");
  // computeDomainSeparator uses testnet config — recompute here for mainnet:
  const { encodeAbiParameters } = await import("viem");
  const domainTypehash = keccak256(
    new TextEncoder().encode("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
  );
  const localSep = keccak256(
    encodeAbiParameters(
      [{ type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }, { type: "uint256" }, { type: "address" }],
      [domainTypehash, keccak256(new TextEncoder().encode("MandatePay")), keccak256(new TextEncoder().encode("1")), BigInt(CHAIN_ID), MANDATE_PAY],
    ),
  );
  console.log(`DOMAIN_SEPARATOR on-chain: ${onChainSep}`);
  console.log(`DOMAIN_SEPARATOR local   : ${localSep}`);
  if (onChainSep.toLowerCase() !== localSep.toLowerCase()) {
    throw new Error("DOMAIN_SEPARATOR MISMATCH — refusing to sign (chainId/contract wrong)");
  }
  void computeDomainSeparator;

  const usdtBefore = (await publicClient.readContract({
    address: USDT, abi: ERC20_ABI, functionName: "balanceOf", args: [account.address],
  })) as bigint;
  const hskBefore = await publicClient.getBalance({ address: account.address });
  console.log(`Balances before: HSK=${hskBefore} USDT=${usdtBefore}`);

  const mandate = buildMandate({
    payer: account.address,
    payee: "0x000000000000000000000000000000000000cafe",
    token: USDT,
    maxPerTx: 10_000_000n,
    dailyCap: 50_000_000n,
    expirySecondsFromNow: 7 * 24 * 3600,
    nonce: 2n, // mainnet nonce 1 used by the 2 Dec 15:15 demo — next run uses 2
    salt: keccak256(toHex("hsk-agent-e2e-mainnet-2026-12-02")),
  });
  const mandateId = mandateIdOf(mandate);
  console.log(`MandateId: ${mandateId}`);

  const signature = await account.signTypedData({
    domain: DOMAIN, types: MANDATE_TYPES, primaryType: "Mandate", message: { ...mandate },
  });
  const recovered = await recoverTypedDataAddress({
    domain: DOMAIN, types: MANDATE_TYPES, primaryType: "Mandate", message: { ...mandate }, signature,
  });
  if (recovered.toLowerCase() !== account.address.toLowerCase()) throw new Error("mandate signature recovery mismatch");
  console.log("Mandate signature OK (recovered = payer)");

  const createTx = await walletClient.writeContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "createMandate", args: [mandate as never, signature],
  });
  console.log(`createMandate tx: ${createTx}`);
  await publicClient.waitForTransactionReceipt({ hash: createTx });

  const allowance = (await publicClient.readContract({
    address: USDT, abi: ERC20_ABI, functionName: "allowance", args: [account.address, MANDATE_PAY],
  })) as bigint;
  let approveTx: Hex | "0x" = "0x";
  if (allowance < 1_000_000n) {
    approveTx = await walletClient.writeContract({
      address: USDT, abi: ERC20_ABI, functionName: "approve", args: [MANDATE_PAY, 1_000_000n],
    });
    console.log(`approve tx: ${approveTx}`);
    await publicClient.waitForTransactionReceipt({ hash: approveTx });
  } else {
    console.log("USDT allowance already sufficient — no approve tx");
  }

  const paySig = await account.signTypedData({
    domain: DOMAIN, types: PAYMENT_TYPES, primaryType: "Payment",
    message: { mandateId, amount: 1_000_000n, nonce: 0n },
  });
  const payTx = await walletClient.writeContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "executePayment",
    args: [mandateId, 1_000_000n, 0n, paySig],
  });
  console.log(`executePayment tx: ${payTx}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: payTx });
  console.log(`Payment receipt: block ${receipt.blockNumber}, status ${receipt.status}`);
  if (receipt.status !== "success") throw new Error("executePayment tx FAILED on-chain");

  // Resolve the receipt on-chain (mainnet contract — receipts.ts helpers are
  // testnet-bound via config MANDATE_PAY, so resolve inline here).
  const payReceipt = await publicClient.waitForTransactionReceipt({ hash: payTx });
  const payBlock = await publicClient.getBlock({ blockNumber: payReceipt.blockNumber });
  const payLog = payReceipt.logs.find(
    (l) => l.address.toLowerCase() === MANDATE_PAY.toLowerCase() && l.topics.length >= 4,
  );
  if (!payLog) throw new Error(`no PaymentExecuted log in tx ${payTx}`);
  const logMandateId = payLog.topics[1] as Hex;
  const logPayer = ("0x" + (payLog.topics[2] as string).slice(-40)) as `0x${string}`;
  const logPayee = ("0x" + (payLog.topics[3] as string).slice(-40)) as `0x${string}`;
  const { decodeAbiParameters } = await import("viem");
  const [logToken, logAmount] = decodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }, { type: "uint256" }],
    payLog.data,
  ) as [`0x${string}`, bigint, bigint];
  const resolvedReceiptId = computeReceiptId(
    logMandateId, logPayer, logPayee, logToken, logAmount, payBlock.timestamp, 0n,
  );
  const r = (await publicClient.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "getReceipt", args: [resolvedReceiptId],
  })) as { mandateId: Hex; payer: `0x${string}`; payee: `0x${string}`; token: `0x${string}`; amount: bigint; timestamp: bigint };
  const resolved = {
    receiptId: resolvedReceiptId,
    record: {
      mandateId: r.mandateId, payer: r.payer, payee: r.payee, token: r.token,
      amount: r.amount.toString(), timestamp: r.timestamp.toString(),
    },
  };
  console.log(`ReceiptId: ${resolved.receiptId}`);
  console.log(`Receipt on-chain: ${JSON.stringify(resolved.record)}`);
  const ok =
    resolved.record.mandateId.toLowerCase() === mandateId.toLowerCase() &&
    resolved.record.payer.toLowerCase() === account.address.toLowerCase() &&
    resolved.record.payee.toLowerCase() === "0x000000000000000000000000000000000000cafe" &&
    resolved.record.amount === "1000000";
  if (!ok) throw new Error("receipt verification FAILED — fields do not match the mandate/payment");

  const active = await publicClient.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "isMandateActive", args: [mandateId],
  });
  const spent = await publicClient.readContract({
    address: MANDATE_PAY, abi: MANDATE_PAY_ABI, functionName: "spentTodayAmount", args: [mandateId],
  });
  const usdtAfter = (await publicClient.readContract({
    address: USDT, abi: ERC20_ABI, functionName: "balanceOf", args: [account.address],
  })) as bigint;
  const hskAfter = await publicClient.getBalance({ address: account.address });
  console.log(`Mandate active: ${active}; spentToday: ${spent}`);
  console.log(`Balances after: HSK=${hskAfter} USDT=${usdtAfter}`);

  const out = {
    date: new Date().toISOString(),
    chainId: CHAIN_ID,
    offerId: "offer-market-research",
    mandateId,
    mandate: {
      payer: mandate.payer, payee: mandate.payee, token: mandate.token,
      maxPerTx: mandate.maxPerTx.toString(), dailyCap: mandate.dailyCap.toString(),
      expiry: mandate.expiry.toString(), nonce: mandate.nonce.toString(), salt: mandate.salt,
    },
    createTx, approveTx, payTx,
    payBlock: receipt.blockNumber.toString(),
    receiptId: resolved.receiptId,
    receipt: resolved.record,
    explorerPayTx: `${EXPLORER_TX}${payTx}`,
    balancesBefore: { hsk: hskBefore.toString(), usdt: usdtBefore.toString() },
    balancesAfter: { hsk: hskAfter.toString(), usdt: usdtAfter.toString() },
  };
  const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "e2e-result-mainnet-2026-12-02.json"), JSON.stringify(out, null, 2));
  console.log("\nMAINNET E2E DEMO PASSED — receipt verified on-chain. Result saved to data/e2e-result-mainnet-2026-12-02.json");
}

main().catch((e) => {
  console.error("MAINNET E2E FAILED:", e?.shortMessage ?? e?.message ?? e);
  process.exit(1);
});
