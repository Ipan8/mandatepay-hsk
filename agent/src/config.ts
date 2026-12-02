// Shared constants + ABIs. Source of truth for addresses:
// ../docs/deployed-testnet.json + ../docs/deployment-log-2026-11-25.md
// (HSK testnet, chain 133). NEVER hardcode mainnet here.
import { parseAbi } from "viem";

export const CHAIN_ID = 133;
export const RPC_URL = "https://testnet.hsk.xyz";
export const EXPLORER_TX = "https://testnet-explorer.hskchain.net/tx/";
export const EXPLORER_ADDR = "https://testnet-explorer.hskchain.net/address/";

export const MANDATE_PAY = "0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8" as const;
export const TEST_USDT = "0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a" as const;
export const TEST_USDC = "0x47725537961326e4b906558BD208012c6C11aCa2" as const;
export const MOCK_USDT = "0x80B416d32fD4A70161eeE887ac9bDAD43D93849b" as const;
export const AGENT_ADDRESS = "0xa9cB01C54930511202fd75734bcdDe8FbE9B2453" as const;

export const EIP712_NAME = "MandatePay";
export const EIP712_VERSION = "1";

export const MANDATE_PAY_ABI = parseAbi([
  "function DOMAIN_SEPARATOR() view returns (bytes32)",
  "function mandateIdOf((address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt) mandate) view returns (bytes32)",
  "function createMandate((address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt) mandate, bytes signature) returns (bytes32)",
  "function executePayment(bytes32 mandateId, uint256 amount, uint256 paymentNonce, bytes signature) returns (bytes32)",
  "function cancelMandate(bytes32 mandateId)",
  "function getMandate(bytes32 mandateId) view returns ((address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt) mandate, bool active)",
  "function getReceipt(bytes32 receiptId) view returns ((bytes32 mandateId,address payer,address payee,address token,uint256 amount,uint256 timestamp) receipt)",
  "function isMandateActive(bytes32 mandateId) view returns (bool)",
  "function isNonceUsed(bytes32 mandateId, uint256 paymentNonce) view returns (bool)",
  "function isCreateNonceUsed(address payer, uint256 nonce) view returns (bool)",
  "function spentTodayAmount(bytes32 mandateId) view returns (uint256)",
  "event MandateCreated(bytes32 indexed mandateId, address indexed payer, address indexed payee, address token, uint256 maxPerTx, uint256 dailyCap, uint256 expiry)",
  "event PaymentExecuted(bytes32 indexed mandateId, address indexed payer, address indexed payee, address token, uint256 amount, uint256 timestamp)",
  "event MandateCancelled(bytes32 indexed mandateId, address indexed payer)",
]);

export const ERC20_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
]);
