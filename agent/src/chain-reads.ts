// Chain reads shared by the local server (agent/src/server.ts) and the hosted
// Vercel functions (api/*). Everything here reads HSK TESTNET (chain 133)
// via RPC — no local files, so it works identically on serverless.
import { decodeAbiParameters, encodeAbiParameters, parseAbiItem, type Address, type Hex, type PublicClient } from "viem";
import { AGENT_ADDRESS, MANDATE_PAY, MANDATE_PAY_ABI } from "./config.js";

export const MANDATE_CREATED_FROM_BLOCK = 36190000n;

const BLOCKSCOUT_API = "https://testnet-explorer.hskchain.net/api";

export interface RawLog {
  topics: Hex[];
  data: Hex;
  blockNumber: bigint;
  txHash: Hex;
}

/**
 * Logs via the Blockscout explorer API (fast: full range in ~4 s). The HSK
 * testnet RPC is unusable for wide log scans (rejects ranges > ~5,000 blocks
 * and times out on chunks), so Blockscout is the primary path.
 */
export async function fetchLogsFromBlockscout(args: {
  address: Address;
  fromBlock: bigint;
  toBlock?: bigint | "latest";
  topic0: Hex;
  topic2?: Hex;
}): Promise<RawLog[]> {
  const params = new URLSearchParams({
    module: "logs",
    action: "getLogs",
    address: args.address,
    fromBlock: args.fromBlock.toString(),
    toBlock: args.toBlock === "latest" || args.toBlock === undefined ? "latest" : args.toBlock.toString(),
    topic0: args.topic0,
  });
  if (args.topic2) {
    params.set("topic0_2_opr", "and");
    params.set("topic2", args.topic2);
  }
  const res = await fetch(`${BLOCKSCOUT_API}?${params}`, { signal: AbortSignal.timeout(20000) });
  const d = (await res.json()) as { status: string; message?: string; result: any[] };
  if (d.status !== "1" || !Array.isArray(d.result)) {
    throw new Error(`Blockscout getLogs failed: ${d.message ?? JSON.stringify(d).slice(0, 200)}`);
  }
  return d.result.map((r) => ({
    topics: r.topics as Hex[],
    data: r.data as Hex,
    blockNumber: BigInt(r.blockNumber),
    txHash: r.transactionHash as Hex,
  }));
}

/**
 * eth_getLogs over a big range, chunked. The HSK testnet RPC rejects ranges
 * above ~5,000 blocks ("block range too large" — verified: 5,000 OK, 10,000
 * fails), so the range is split into 5,000-block chunks fetched 8 at a time.
 * FALLBACK only — Blockscout is primary (see fetchLogsFromBlockscout).
 */
export async function getLogsChunked(
  client: PublicClient,
  args: { address: Address; event: any; args?: any; fromBlock: bigint; toBlock?: bigint | "latest" },
): Promise<any[]> {
  const latest = args.toBlock === "latest" || args.toBlock === undefined
    ? await client.getBlockNumber()
    : args.toBlock;
  const CHUNK = 5000n;
  const ranges: Array<[bigint, bigint]> = [];
  for (let from = args.fromBlock; from <= latest; from += CHUNK) {
    const to = from + CHUNK - 1n > latest ? latest : from + CHUNK - 1n;
    ranges.push([from, to]);
  }
  const out: any[] = [];
  const CONCURRENCY = 8;
  for (let i = 0; i < ranges.length; i += CONCURRENCY) {
    const batch = ranges.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(([from, to]) =>
        client.getLogs({
          address: args.address,
          event: args.event,
          args: args.args,
          fromBlock: from,
          toBlock: to,
        } as any),
      ),
    );
    for (const r of results) out.push(...(r as any[]));
  }
  return out;
}

/** First create-nonce the agent has NOT used yet (checked on-chain). */
export async function nextFreeCreateNonce(
  client: PublicClient,
  payer: Address = AGENT_ADDRESS,
  from = 2,
  to = 50,
): Promise<number> {
  for (let n = from; n <= to; n++) {
    const used = await client.readContract({
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "isCreateNonceUsed",
      args: [payer, BigInt(n)],
    });
    if (!used) return n;
  }
  throw new Error(`no free create nonce in ${from}..${to}`);
}

/** First payment-nonce NOT used yet for this mandate (checked on-chain). */
export async function nextFreePaymentNonce(
  client: PublicClient,
  mandateId: Hex,
  to = 10,
): Promise<number> {
  for (let n = 0; n <= to; n++) {
    const used = await client.readContract({
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "isNonceUsed",
      args: [mandateId, BigInt(n)],
    });
    if (!used) return n;
  }
  throw new Error(`no free payment nonce in 0..${to} for ${mandateId}`);
}

export interface AgentMandateRow {
  mandateId: Hex;
  payer: Address;
  payee: Address;
  token: Address;
  maxPerTx: string;
  dailyCap: string;
  expiry: number;
  active: boolean | null;
  spentToday: string;
  label: string;
  blockNumber: string;
  txHash: Hex;
}

const PAYEE_LABELS: Record<string, string> = {
  "0x000000000000000000000000000000000000cafe": "HSK market research",
  "0x000000000000000000000000000000000000d0c1": "Document summary",
  "0x0000000000000000000000000000000000009a11": "Price monitoring",
};

/**
 * All mandates the agent created on testnet (from MandateCreated events),
 * enriched with on-chain active + spent-today. Newest first.
 * Logs come from Blockscout (fast over the full range); chunked RPC is the
 * fallback if Blockscout is unreachable.
 */
export async function listAgentMandates(client: PublicClient): Promise<AgentMandateRow[]> {
  const MANDATE_CREATED_SIG = "0x70b7241bc2e40eef8a56acc9f5054762120e7828101966c720067729dbab27b4" as Hex;
  const payerTopic = ("0x" + "0".repeat(24) + AGENT_ADDRESS.slice(2).toLowerCase()) as Hex;
  let raw: RawLog[];
  try {
    raw = await fetchLogsFromBlockscout({
      address: MANDATE_PAY,
      fromBlock: MANDATE_CREATED_FROM_BLOCK,
      toBlock: "latest",
      topic0: MANDATE_CREATED_SIG,
      topic2: payerTopic,
    });
  } catch {
    const logs = await getLogsChunked(client, {
      address: MANDATE_PAY,
      event: parseAbiItem(
        "event MandateCreated(bytes32 indexed mandateId, address indexed payer, address indexed payee, address token, uint256 maxPerTx, uint256 dailyCap, uint256 expiry)",
      ),
      args: { payer: AGENT_ADDRESS },
      fromBlock: MANDATE_CREATED_FROM_BLOCK,
      toBlock: "latest",
    });
    raw = logs.map((l) => ({
      topics: [MANDATE_CREATED_SIG, l.args.mandateId, ("0x" + "0".repeat(24) + (l.args.payer as string).slice(2).toLowerCase()) as Hex, ("0x" + "0".repeat(24) + (l.args.payee as string).slice(2).toLowerCase()) as Hex],
      data: encodeMandateCreatedData(l.args.token, l.args.maxPerTx, l.args.dailyCap, l.args.expiry),
      blockNumber: l.blockNumber as bigint,
      txHash: l.transactionHash as Hex,
    }));
  }
  const rows = await Promise.all(
    raw.map(async (l) => {
      const mandateId = l.topics[1] as Hex;
      const payee = ("0x" + l.topics[3].slice(-40)) as Address;
      const [token, maxPerTx, dailyCap, expiry] = decodeAbiParameters(
        [{ type: "address" }, { type: "uint256" }, { type: "uint256" }, { type: "uint256" }],
        l.data,
      ) as [Address, bigint, bigint, bigint];
      // Enrichment is best-effort: the testnet RPC is slow/flaky, and one
      // slow read must not fail the whole listing (the UI shows "?" then).
      // Each read is also time-boxed so a hung RPC degrades fast.
      const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T | null> =>
        Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
      const [active, spentToday] = await Promise.all([
        withTimeout(
          client.readContract({
            address: MANDATE_PAY,
            abi: MANDATE_PAY_ABI,
            functionName: "isMandateActive",
            args: [mandateId],
          }),
          8000,
        ),
        withTimeout(
          client.readContract({
            address: MANDATE_PAY,
            abi: MANDATE_PAY_ABI,
            functionName: "spentTodayAmount",
            args: [mandateId],
          }),
          8000,
        ),
      ]);
      return {
        mandateId,
        payer: AGENT_ADDRESS,
        payee,
        token,
        maxPerTx: maxPerTx.toString(),
        dailyCap: dailyCap.toString(),
        expiry: Number(expiry),
        active,
        spentToday: (spentToday ?? 0n).toString(),
        label: PAYEE_LABELS[payee.toLowerCase()] ?? "via Agent API",
        blockNumber: l.blockNumber.toString(),
        txHash: l.txHash,
      };
    }),
  );
  return rows.reverse();
}

function encodeMandateCreatedData(token: Address, maxPerTx: bigint, dailyCap: bigint, expiry: bigint): Hex {
  return encodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }, { type: "uint256" }, { type: "uint256" }],
    [token, maxPerTx, dailyCap, expiry],
  );
}
