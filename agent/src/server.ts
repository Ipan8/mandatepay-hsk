// HTTP API for the UI (Node http, no framework).
//   GET  /offers            — seller-agent offers
//   POST /mandate           — create+sign a mandate for an offer (body: offerId, createNonce, salt?, maxPerTx?, dailyCap?, expirySecondsFromNow?)
//   POST /pay               — execute a payment (body: mandateId, amount, paymentNonce)
//   GET  /mandates          — mandates created by this server (data/mandates.json)
//   GET  /receipts?fromBlock= — PaymentExecuted events (default: from deploy block 36190000)
//   GET  /receipts?receiptId=0x… — single receipt via getReceipt
//   GET  /balance           — agent tHSK / TEST USDT / TEST USDC
//   GET  /health
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { keccak256, toHex, type Address, type Hex } from "viem";
import { MANDATE_PAY, TEST_USDT } from "./config.js";
import { buildMandate, mandateIdOf } from "./mandate.js";
import { HspCompatibleGateway } from "./hsp.js";
import { getOffer, listOffers } from "./offers.js";
import { getReceipt, getReceiptByTxHash, listPaymentEvents, makePublicClient } from "./receipts.js";
import { loadAgentAccount } from "./wallet.js";

const PORT = Number(process.env.PORT ?? 3100);
const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const MANDATES_FILE = join(DATA_DIR, "mandates.json");

interface StoredMandate {
  mandateId: Hex;
  offerId: string;
  payer: Address;
  payee: Address;
  token: Address;
  maxPerTx: string;
  dailyCap: string;
  expiry: string;
  nonce: string;
  salt: Hex;
  createTx: string;
  createdAt: string;
}

function loadMandates(): StoredMandate[] {
  if (!existsSync(MANDATES_FILE)) return [];
  return JSON.parse(readFileSync(MANDATES_FILE, "utf8")) as StoredMandate[];
}
function saveMandate(m: StoredMandate) {
  mkdirSync(DATA_DIR, { recursive: true });
  const all = loadMandates();
  all.push(m);
  writeFileSync(MANDATES_FILE, JSON.stringify(all, null, 2));
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body, null, 2));
}

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

const gateway = new HspCompatibleGateway(loadAgentAccount());
const publicClient = makePublicClient();

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
    const path = url.pathname;

    if (req.method === "GET" && path === "/health") {
      return send(res, 200, { ok: true, chainId: 133, contract: MANDATE_PAY, gateway: "HspCompatibleGateway (on-chain fallback — see README)" });
    }
    if (req.method === "GET" && path === "/offers") {
      return send(res, 200, listOffers());
    }
    if (req.method === "GET" && path === "/balance") {
      return send(res, 200, await gateway.balances());
    }
    if (req.method === "GET" && path === "/mandates") {
      const stored = loadMandates();
      const enriched = await Promise.all(
        stored.map(async (m) => ({
          ...m,
          active: await publicClient.readContract({
            address: MANDATE_PAY,
            abi: (await import("./config.js")).MANDATE_PAY_ABI,
            functionName: "isMandateActive",
            args: [m.mandateId],
          }),
        })),
      );
      return send(res, 200, enriched);
    }
    if (req.method === "GET" && path === "/receipts") {
      const receiptId = url.searchParams.get("receiptId");
      if (receiptId) {
        return send(res, 200, await getReceipt(publicClient, receiptId as Hex));
      }
      const fromBlock = BigInt(url.searchParams.get("fromBlock") ?? "36190000");
      return send(res, 200, await listPaymentEvents(publicClient, fromBlock));
    }

    if (req.method === "POST" && path === "/mandate") {
      const body = await readBody(req);
      const offer = getOffer(body.offerId);
      if (!offer) return send(res, 404, { error: `offer ${body.offerId} not found` });
      if (body.createNonce === undefined) {
        return send(res, 400, { error: "createNonce is required (must be unused for the payer)" });
      }
      const salt: Hex = body.salt ?? keccak256(toHex(`mandate-${offer.id}-${body.createNonce}-${Date.now()}`));
      const mandate = buildMandate({
        payer: gateway.account.address,
        payee: offer.payee,
        token: (offer.token ?? TEST_USDT) as Address,
        maxPerTx: BigInt(body.maxPerTx ?? offer.price),
        dailyCap: BigInt(body.dailyCap ?? "5000000"), // 5 USDT/day default
        expirySecondsFromNow: Number(body.expirySecondsFromNow ?? 7 * 24 * 3600),
        nonce: BigInt(body.createNonce),
        salt,
      });
      const { signMandate } = await import("./mandate.js");
      const signature = await signMandate(gateway.account, mandate);
      const verify = await gateway.verifyMandate(mandate, signature);
      if (!verify.ok) return send(res, 400, { error: `mandate verification failed: ${verify.reason}` });
      const createTx = await gateway.createMandate(mandate, signature);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: createTx });
      if (receipt.status !== "success") return send(res, 500, { error: "createMandate tx failed", createTx });
      const stored: StoredMandate = {
        mandateId: mandateIdOf(mandate),
        offerId: offer.id,
        payer: mandate.payer,
        payee: mandate.payee,
        token: mandate.token,
        maxPerTx: mandate.maxPerTx.toString(),
        dailyCap: mandate.dailyCap.toString(),
        expiry: mandate.expiry.toString(),
        nonce: mandate.nonce.toString(),
        salt: mandate.salt,
        createTx,
        createdAt: new Date().toISOString(),
      };
      saveMandate(stored);
      return send(res, 201, { ...stored, explorer: `https://testnet-explorer.hskchain.net/tx/${createTx}` });
    }

    if (req.method === "POST" && path === "/pay") {
      const body = await readBody(req);
      if (!body.mandateId || body.amount === undefined || body.paymentNonce === undefined) {
        return send(res, 400, { error: "mandateId, amount, paymentNonce are required" });
      }
      const { txHash } = await gateway.executePayment(
        body.mandateId as Hex,
        BigInt(body.amount),
        BigInt(body.paymentNonce),
      );
      const resolved = await getReceiptByTxHash(publicClient, txHash, BigInt(body.paymentNonce));
      return send(res, 200, {
        payTx: txHash,
        explorer: `https://testnet-explorer.hskchain.net/tx/${txHash}`,
        receiptId: resolved.receiptId,
        receipt: resolved.record,
        blockNumber: resolved.blockNumber.toString(),
      });
    }

    return send(res, 404, { error: "not found" });
  } catch (err: any) {
    return send(res, 500, { error: err?.shortMessage ?? err?.message ?? String(err) });
  }
});

server.listen(PORT, () => {
  console.log(`MandatePay agent API listening on http://localhost:${PORT}`);
  console.log(`Contract: ${MANDATE_PAY} (HSK testnet 133)`);
});
