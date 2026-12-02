// EIP-712 mandate + payment builder/signing (viem).
// MUST match contracts/src/MandatePay.sol exactly:
//   NAME "MandatePay", VERSION "1"
//   Mandate(address payer,address payee,address token,uint256 maxPerTx,
//           uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt)
//   Payment(bytes32 mandateId,uint256 amount,uint256 nonce)
// Domain separator is verified against the on-chain value in domain-check.ts.
import {
  encodeAbiParameters,
  keccak256,
  recoverTypedDataAddress,
  type Address,
  type Hex,
} from "viem";
import { CHAIN_ID, EIP712_NAME, EIP712_VERSION, MANDATE_PAY } from "./config.js";

export interface Mandate {
  payer: Address;
  payee: Address;
  token: Address;
  maxPerTx: bigint;
  dailyCap: bigint;
  expiry: bigint;
  nonce: bigint;
  salt: Hex;
}

export const MANDATE_TYPES = {
  Mandate: [
    { name: "payer", type: "address" },
    { name: "payee", type: "address" },
    { name: "token", type: "address" },
    { name: "maxPerTx", type: "uint256" },
    { name: "dailyCap", type: "uint256" },
    { name: "expiry", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "salt", type: "bytes32" },
  ],
} as const;

export const PAYMENT_TYPES = {
  Payment: [
    { name: "mandateId", type: "bytes32" },
    { name: "amount", type: "uint256" },
    { name: "nonce", type: "uint256" },
  ],
} as const;

export function eip712Domain() {
  return {
    name: EIP712_NAME,
    version: EIP712_VERSION,
    chainId: CHAIN_ID,
    verifyingContract: MANDATE_PAY,
  } as const;
}

/** Local domain separator, computed the same way as the contract constructor. */
export function computeDomainSeparator(): Hex {
  const domainTypehash = keccak256(
    new TextEncoder().encode(
      "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)",
    ),
  );
  return keccak256(
    encodeAbiParameters(
      [
        { type: "bytes32" },
        { type: "bytes32" },
        { type: "bytes32" },
        { type: "uint256" },
        { type: "address" },
      ],
      [
        domainTypehash,
        keccak256(new TextEncoder().encode(EIP712_NAME)),
        keccak256(new TextEncoder().encode(EIP712_VERSION)),
        BigInt(CHAIN_ID),
        MANDATE_PAY,
      ],
    ),
  );
}

/** mandateId = keccak256(abi.encode(all mandate fields)) — matches MandatePay.mandateIdOf. */
export function mandateIdOf(m: Mandate): Hex {
  return keccak256(
    encodeAbiParameters(
      [
        { type: "address" },
        { type: "address" },
        { type: "address" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "bytes32" },
      ],
      [m.payer, m.payee, m.token, m.maxPerTx, m.dailyCap, m.expiry, m.nonce, m.salt],
    ),
  );
}

export function buildMandate(input: {
  payer: Address;
  payee: Address;
  token: Address;
  maxPerTx: bigint;
  dailyCap: bigint;
  expirySecondsFromNow: number;
  nonce: bigint;
  salt: Hex;
}): Mandate {
  const expiry = BigInt(Math.floor(Date.now() / 1000) + input.expirySecondsFromNow);
  return {
    payer: input.payer,
    payee: input.payee,
    token: input.token,
    maxPerTx: input.maxPerTx,
    dailyCap: input.dailyCap,
    expiry,
    nonce: input.nonce,
    salt: input.salt,
  };
}

/** Sign a Mandate struct with an viem account (signTypedData). */
export async function signMandate(
  account: { signTypedData: (args: any) => Promise<Hex> },
  mandate: Mandate,
): Promise<Hex> {
  return account.signTypedData({
    domain: eip712Domain(),
    types: MANDATE_TYPES,
    primaryType: "Mandate",
    message: { ...mandate },
  });
}

/** Sign a Payment struct (mandateId, amount, payment nonce). */
export async function signPayment(
  account: { signTypedData: (args: any) => Promise<Hex> },
  mandateId: Hex,
  amount: bigint,
  paymentNonce: bigint,
): Promise<Hex> {
  return account.signTypedData({
    domain: eip712Domain(),
    types: PAYMENT_TYPES,
    primaryType: "Payment",
    message: { mandateId, amount, nonce: paymentNonce },
  });
}

/** Recover the signer of a mandate signature (offline verification, no RPC). */
export async function recoverMandateSigner(mandate: Mandate, signature: Hex): Promise<Address> {
  return recoverTypedDataAddress({
    domain: eip712Domain(),
    types: MANDATE_TYPES,
    primaryType: "Mandate",
    message: { ...mandate },
    signature,
  });
}

/** Recover the signer of a payment signature (offline verification, no RPC). */
export async function recoverPaymentSigner(
  mandateId: Hex,
  amount: bigint,
  paymentNonce: bigint,
  signature: Hex,
): Promise<Address> {
  return recoverTypedDataAddress({
    domain: eip712Domain(),
    types: PAYMENT_TYPES,
    primaryType: "Payment",
    message: { mandateId, amount, nonce: paymentNonce },
    signature,
  });
}
