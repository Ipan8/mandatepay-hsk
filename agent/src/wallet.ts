// Wallet loading: agent private key ONLY from /home/hatch/.agent-wallets/evm.json
// (or AGENT_WALLET_FILE env override). Loaded in-memory, NEVER printed/logged/written.
import { readFileSync } from "node:fs";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";

export function loadAgentAccount(): PrivateKeyAccount {
  const path = process.env.AGENT_WALLET_FILE ?? "/home/hatch/.agent-wallets/evm.json";
  const raw = JSON.parse(readFileSync(path, "utf8")) as {
    address: string;
    private_key: string;
  };
  const pk = raw.private_key.startsWith("0x")
    ? (raw.private_key as `0x${string}`)
    : (`0x${raw.private_key}` as `0x${string}`);
  const account = privateKeyToAccount(pk);
  if (account.address.toLowerCase() !== raw.address.toLowerCase()) {
    throw new Error("Agent wallet file address mismatch — refusing to proceed");
  }
  return account;
}
