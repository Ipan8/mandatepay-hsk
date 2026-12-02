// Receipt indexer: read PaymentExecuted events + getReceipt via RPC (HSK testnet).
import {
  createPublicClient,
  encodeAbiParameters,
  http,
  keccak256,
  parseAbiItem,
  type Address,
  type Hash,
  type Hex,
  type PublicClient,
} from "viem";
import { hskTestnet } from "./chain.js";
import { MANDATE_PAY, MANDATE_PAY_ABI, RPC_URL } from "./config.js";

export interface ReceiptRecord {
  mandateId: Hex;
  payer: Address;
  payee: Address;
  token: Address;
  amount: string;
  timestamp: string;
}

export interface PaymentEvent {
  mandateId: Hex;
  payer: Address;
  payee: Address;
  token: Address;
  amount: string;
  timestamp: string;
  blockNumber: string;
  txHash: Hash;
}

export function makePublicClient(): PublicClient {
  return createPublicClient({ chain: hskTestnet, transport: http(RPC_URL) });
}

/**
 * receiptId = keccak256(abi.encode(mandateId, payer, payee, token, amount,
 *   block.timestamp, paymentNonce)) — matches MandatePay.executePayment.
 * NOTE (from 25 Nov log): the receiptId logged by a *simulation* differs from
 * the on-chain one because block.timestamp differs. Always recompute from
 * the REAL block timestamp of the executed tx.
 */
export function computeReceiptId(
  mandateId: Hex,
  payer: Address,
  payee: Address,
  token: Address,
  amount: bigint,
  blockTimestamp: bigint,
  paymentNonce: bigint,
): Hex {
  return keccak256(
    encodeAbiParameters(
      [
        { type: "bytes32" },
        { type: "address" },
        { type: "address" },
        { type: "address" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "uint256" },
      ],
      [mandateId, payer, payee, token, amount, blockTimestamp, paymentNonce],
    ),
  );
}

/** Read a receipt from the contract by receiptId. Returns null fields if unset. */
export async function getReceipt(
  client: PublicClient,
  receiptId: Hex,
): Promise<ReceiptRecord> {
  const r = await client.readContract({
    address: MANDATE_PAY,
    abi: MANDATE_PAY_ABI,
    functionName: "getReceipt",
    args: [receiptId],
  });
  return {
    mandateId: r.mandateId,
    payer: r.payer,
    payee: r.payee,
    token: r.token,
    amount: r.amount.toString(),
    timestamp: r.timestamp.toString(),
  };
}

/** Fetch PaymentExecuted events in a block range. */
export async function listPaymentEvents(
  client: PublicClient,
  fromBlock: bigint,
  toBlock: bigint | "latest" = "latest",
): Promise<PaymentEvent[]> {
  const logs = await client.getLogs({
    address: MANDATE_PAY,
    event: parseAbiItem(
      "event PaymentExecuted(bytes32 indexed mandateId, address indexed payer, address indexed payee, address token, uint256 amount, uint256 timestamp)",
    ),
    fromBlock,
    toBlock,
  });
  return logs.map((l) => ({
    mandateId: l.args.mandateId as Hex,
    payer: l.args.payer as Address,
    payee: l.args.payee as Address,
    token: l.args.token as Address,
    amount: (l.args.amount as bigint).toString(),
    timestamp: (l.args.timestamp as bigint).toString(),
    blockNumber: l.blockNumber.toString(),
    txHash: l.transactionHash,
  }));
}

/**
 * Resolve the on-chain receipt for an executed payment tx: fetch the tx
 * receipt + its block timestamp, recompute receiptId, read getReceipt.
 */
export async function getReceiptByTxHash(
  client: PublicClient,
  txHash: Hash,
  paymentNonce: bigint,
): Promise<{ receiptId: Hex; record: ReceiptRecord; blockNumber: bigint; blockTimestamp: bigint }> {
  const txReceipt = await client.waitForTransactionReceipt({ hash: txHash });
  if (txReceipt.status !== "success") throw new Error(`tx ${txHash} failed on-chain`);
  const block = await client.getBlock({ blockNumber: txReceipt.blockNumber });
  const payLog = txReceipt.logs.find(
    (l) => l.address.toLowerCase() === MANDATE_PAY.toLowerCase() && l.topics.length >= 4,
  );
  if (!payLog) throw new Error(`no PaymentExecuted log in tx ${txHash}`);
  // topics: [sig, mandateId, payer, payee]; data: token, amount, timestamp
  const mandateId = payLog.topics[1] as Hex;
  const payer = ("0x" + (payLog.topics[2] as string).slice(-40)) as Address;
  const payee = ("0x" + (payLog.topics[3] as string).slice(-40)) as Address;
  const [token, amount] = await (async () => {
    const { decodeAbiParameters } = await import("viem");
    const [t, a] = decodeAbiParameters(
      [{ type: "address" }, { type: "uint256" }, { type: "uint256" }],
      payLog.data,
    );
    return [t as Address, a as bigint];
  })();
  const receiptId = computeReceiptId(
    mandateId, payer, payee, token, amount, block.timestamp, paymentNonce,
  );
  const record = await getReceipt(client, receiptId);
  return { receiptId, record, blockNumber: txReceipt.blockNumber, blockTimestamp: block.timestamp };
}
