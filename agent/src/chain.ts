// viem chain definition for HSK testnet (chain 133). viem has no built-in HSK chain.
import { defineChain } from "viem";

export const hskTestnet = defineChain({
  id: 133,
  name: "HSK Testnet",
  nativeCurrency: { name: "HSK", symbol: "tHSK", decimals: 18 },
  rpcUrls: { default: { http: ["https://testnet.hsk.xyz"] } },
  blockExplorers: {
    default: { name: "HSK Testnet Explorer", url: "https://testnet-explorer.hskchain.net" },
  },
  testnet: true,
});
