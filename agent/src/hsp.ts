// "HSP Gateway" — HONEST naming: HspCompatibleGateway.
//
// The official HSP Gateway (HashKey Settlement Platform) CANNOT be used
// directly: its API docs are JS-rendered (hashkey-merchant.github.io returns
// an empty shell to text fetch) and the merchant portal (hsp.hashkey.com /
// merchant.hashkey.com) is login-gated — see ../docs/hsp-research.md.
// There is no public HSP endpoint, API key, or sandbox we could call.
//
// So this class implements the HSP flow *compatibly*, on-chain, via our own
// MandatePay contract — the exact flow Track 2 asks for, step for step:
//   Mandate (EIP-712, signed by payer) -> Gateway verify (signature recovery
//   + cap/expiry checks, off-chain AND on-chain) -> executePayment on-chain
//   -> receipt (PaymentExecuted event + getReceipt).
// If real HSP access is obtained later, this class is the single place to
// swap the transport: point verify/execute at the real gateway and keep the
// MandatePay contract as the settlement layer (IHSPGateway hook exists in
// the contract for exactly that).
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Hash,
  type Hex,
  type PrivateKeyAccount,
  type PublicClient,
  type WalletClient,
} from "viem";
import { hskTestnet } from "./chain.js";
import {
  AGENT_ADDRESS,
  CHAIN_ID,
  ERC20_ABI,
  MANDATE_PAY,
  MANDATE_PAY_ABI,
  RPC_URL,
  TEST_USDC,
  TEST_USDT,
} from "./config.js";
import {
  mandateIdOf,
  recoverMandateSigner,
  recoverPaymentSigner,
  signMandate,
  signPayment,
  type Mandate,
} from "./mandate.js";

export interface GatewayVerifyResult {
  ok: boolean;
  reason?: string;
  mandateId: Hex;
  recoveredSigner?: Address;
}

export class HspCompatibleGateway {
  readonly publicClient: PublicClient;
  readonly walletClient: WalletClient;
  readonly account: PrivateKeyAccount;

  constructor(account: PrivateKeyAccount) {
    this.account = account;
    this.publicClient = createPublicClient({
      chain: hskTestnet,
      transport: http(RPC_URL),
    });
    this.walletClient = createWalletClient({
      account,
      chain: hskTestnet,
      transport: http(RPC_URL),
    });
  }

  /** Step 1 — verify a signed mandate OFF-chain (signature + guardrails). */
  async verifyMandate(mandate: Mandate, signature: Hex): Promise<GatewayVerifyResult> {
    const mandateId = mandateIdOf(mandate);
    const recovered = await recoverMandateSigner(mandate, signature);
    if (recovered.toLowerCase() !== mandate.payer.toLowerCase()) {
      return { ok: false, reason: "signature signer != payer", mandateId, recoveredSigner: recovered };
    }
    if (mandate.maxPerTx === 0n || mandate.dailyCap === 0n) {
      return { ok: false, reason: "maxPerTx/dailyCap must be > 0", mandateId };
    }
    if (mandate.expiry * 1000n <= BigInt(Date.now())) {
      return { ok: false, reason: "mandate expired", mandateId };
    }
    if (mandate.payer === "0x0000000000000000000000000000000000000000" ||
        mandate.payee === "0x0000000000000000000000000000000000000000") {
      return { ok: false, reason: "zero address", mandateId };
    }
    const createUsed = await this.publicClient.readContract({
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "isCreateNonceUsed",
      args: [mandate.payer, mandate.nonce],
    });
    if (createUsed) {
      return { ok: false, reason: `create nonce ${mandate.nonce} already used`, mandateId };
    }
    return { ok: true, mandateId, recoveredSigner: recovered };
  }

  /** Step 2 — register the verified mandate on-chain (createMandate). */
  async createMandate(mandate: Mandate, signature: Hex): Promise<Hash> {
    const { request } = await this.publicClient.simulateContract({
      account: this.account,
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "createMandate",
      args: [mandate as never, signature],
    });
    return this.walletClient.writeContract(request);
  }

  /** Approve the MandatePay contract to pull `amount` of `token` from the payer. */
  async approve(token: Address, amount: bigint): Promise<Hash> {
    const allowance = await this.publicClient.readContract({
      address: token,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: [this.account.address, MANDATE_PAY],
    });
    if (allowance >= amount) return "0x" as Hash; // already approved — no tx needed
    const { request } = await this.publicClient.simulateContract({
      account: this.account,
      address: token,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [MANDATE_PAY, amount],
    });
    return this.walletClient.writeContract(request);
  }

  /** Step 3 — verify a payment signature, then execute it on-chain. */
  async executePayment(
    mandateId: Hex,
    amount: bigint,
    paymentNonce: bigint,
  ): Promise<{ txHash: Hash; signature: Hex }> {
    // Verify off-chain first (same check the contract will do on-chain).
    const [mandate, active] = await this.publicClient.readContract({
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "getMandate",
      args: [mandateId],
    });
    if (!active) throw new Error(`mandate ${mandateId} not active`);
    if (amount > mandate.maxPerTx) {
      throw new Error(`amount ${amount} exceeds maxPerTx ${mandate.maxPerTx}`);
    }
    const signature = await signPayment(this.account, mandateId, amount, paymentNonce);
    const recovered = await recoverPaymentSigner(mandateId, amount, paymentNonce, signature);
    if (recovered.toLowerCase() !== mandate.payer.toLowerCase()) {
      throw new Error("payment signature recovery mismatch (refusing to send)");
    }
    const { request } = await this.publicClient.simulateContract({
      account: this.account,
      address: MANDATE_PAY,
      abi: MANDATE_PAY_ABI,
      functionName: "executePayment",
      args: [mandateId, amount, paymentNonce, signature],
    });
    const txHash = await this.walletClient.writeContract(request);
    return { txHash, signature };
  }

  /** Convenience: full flow — sign mandate, verify, create, approve, pay. */
  async payForOffer(mandate: Mandate, amount: bigint, paymentNonce: bigint) {
    const signature = await signMandate(this.account, mandate);
    const verify = await this.verifyMandate(mandate, signature);
    if (!verify.ok) throw new Error(`mandate verification failed: ${verify.reason}`);
    const mandateId = verify.mandateId;
    const createTx = await this.createMandate(mandate, signature);
    await this.publicClient.waitForTransactionReceipt({ hash: createTx });
    const approveTx = await this.approve(mandate.token, amount);
    if (approveTx !== ("0x" as Hash)) {
      await this.publicClient.waitForTransactionReceipt({ hash: approveTx });
    }
    const { txHash } = await this.executePayment(mandateId, amount, paymentNonce);
    const receipt = await this.publicClient.waitForTransactionReceipt({ hash: txHash });
    return { mandateId, createTx, approveTx, payTx: txHash, receipt };
  }

  async balances() {
    const [native, usdt, usdc] = await Promise.all([
      this.publicClient.getBalance({ address: this.account.address }),
      this.publicClient.readContract({
        address: TEST_USDT,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [this.account.address],
      }),
      this.publicClient.readContract({
        address: TEST_USDC,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [this.account.address],
      }),
    ]);
    return { address: this.account.address, tHSK: native.toString(), testUSDT: usdt.toString(), testUSDC: usdc.toString(), chainId: CHAIN_ID, agent: AGENT_ADDRESS };
  }
}
