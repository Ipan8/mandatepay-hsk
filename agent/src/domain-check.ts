// Unit test (no tx sent): the locally computed EIP-712 domain separator,
// mandateId, and signature recovery MUST match the on-chain contract.
// Run: npm run domain-check   (exit 0 = PASS, non-zero = FAIL)
import { keccak256, toHex } from "viem";
import { MANDATE_PAY, MANDATE_PAY_ABI, TEST_USDT } from "./config.js";
import {
  buildMandate,
  computeDomainSeparator,
  mandateIdOf,
  recoverMandateSigner,
  signMandate,
} from "./mandate.js";
import { makePublicClient } from "./receipts.js";
import { loadAgentAccount } from "./wallet.js";

async function main() {
  const client = makePublicClient();
  const account = loadAgentAccount();
  let failures = 0;
  const check = (name: string, ok: boolean, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
    if (!ok) failures++;
  };

  // 1. Domain separator: local vs on-chain
  const onChain = await client.readContract({
    address: MANDATE_PAY,
    abi: MANDATE_PAY_ABI,
    functionName: "DOMAIN_SEPARATOR",
  });
  const local = computeDomainSeparator();
  check("DOMAIN_SEPARATOR local == on-chain", local.toLowerCase() === onChain.toLowerCase(), `local=${local} onchain=${onChain}`);

  // 2. mandateIdOf: local vs on-chain view
  const mandate = buildMandate({
    payer: account.address,
    payee: "0x000000000000000000000000000000000000cafe",
    token: TEST_USDT,
    maxPerTx: 10_000_000n,
    dailyCap: 50_000_000n,
    expirySecondsFromNow: 7 * 24 * 3600,
    nonce: 999001n,
    salt: keccak256(toHex("domain-check-test")),
  });
  const localId = mandateIdOf(mandate);
  const onChainId = await client.readContract({
    address: MANDATE_PAY,
    abi: MANDATE_PAY_ABI,
    functionName: "mandateIdOf",
    args: [mandate as never],
  });
  check("mandateIdOf local == on-chain", localId.toLowerCase() === onChainId.toLowerCase(), `id=${localId}`);

  // 3. Signature recovery: sign mandate, recover signer == payer
  const sig = await signMandate(account, mandate);
  const recovered = await recoverMandateSigner(mandate, sig);
  check("signMandate recovers payer", recovered.toLowerCase() === account.address.toLowerCase(), `recovered=${recovered}`);

  // 4. Create nonce 2 is unused (the one e2e will use) — informational
  const used = await client.readContract({
    address: MANDATE_PAY,
    abi: MANDATE_PAY_ABI,
    functionName: "isCreateNonceUsed",
    args: [account.address, 2n],
  });
  console.log(`INFO  create nonce 2 used on-chain: ${used} (expect false before e2e)`);

  if (failures > 0) {
    console.error(`\n${failures} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nAll domain checks PASSED");
}

main().catch((e) => {
  console.error("domain-check crashed:", e?.shortMessage ?? e?.message ?? e);
  process.exit(1);
});
