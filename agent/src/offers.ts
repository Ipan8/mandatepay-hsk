// Seller-agent offer registry: in-memory + JSON file persistence (data/offers.json).
// Demo offers are priced in TEST USDT (6 decimals). Expiry is a unix timestamp.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TEST_USDT } from "./config.js";
import type { Address } from "viem";

export interface Offer {
  id: string;
  sellerAgent: string;
  title: string;
  description: string;
  price: string; // raw units, 6 decimals (TEST USDT)
  priceDisplay: string; // e.g. "1.00 TEST USDT"
  token: Address;
  payee: Address;
  expiry: number; // unix seconds
}

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const OFFERS_FILE = join(DATA_DIR, "offers.json");

// Demo payee: 0xCAFE (same demo payee as the 25 Nov live test) for offer 1;
// distinct demo seller addresses for offers 2–3 (recorded, no funds involved).
export const DEMO_OFFERS: Offer[] = [
  {
    id: "offer-market-research",
    sellerAgent: "hsk-research-agent",
    title: "HSK market research",
    description: "HSK Chain market summary: TVL, HSKSwap pools, and 24h chain activity.",
    price: "1000000",
    priceDisplay: "1.00 TEST USDT",
    token: TEST_USDT,
    payee: "0x000000000000000000000000000000000000cafe",
    expiry: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  },
  {
    id: "offer-doc-summary",
    sellerAgent: "hsk-docs-agent",
    title: "Document summary",
    description: "Summary of 1 document (max 10 pages) as key bullet points in English.",
    price: "500000",
    priceDisplay: "0.50 TEST USDT",
    token: TEST_USDT,
    payee: "0x000000000000000000000000000000000000d0c1",
    expiry: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  },
  {
    id: "offer-price-monitor",
    sellerAgent: "hsk-price-agent",
    title: "Price monitoring",
    description: "24h HSK/USDT price monitoring with alerts on moves over 5%.",
    price: "2000000",
    priceDisplay: "2.00 TEST USDT",
    token: TEST_USDT,
    payee: "0x0000000000000000000000000000000000009a11",
    expiry: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  },
];

let cache: Offer[] | null = null;

export function listOffers(): Offer[] {
  if (cache) return cache;
  if (existsSync(OFFERS_FILE)) {
    cache = JSON.parse(readFileSync(OFFERS_FILE, "utf8")) as Offer[];
    return cache;
  }
  cache = DEMO_OFFERS;
  // Best-effort persistence only (serverless FS is ephemeral/read-only —
  // never fail the request if the write is impossible).
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(OFFERS_FILE, JSON.stringify(cache, null, 2));
  } catch {
    /* ignore — in-memory offers are the source of truth here */
  }
  return cache;
}

export function getOffer(id: string): Offer | undefined {
  return listOffers().find((o) => o.id === id);
}

export function addOffer(offer: Offer): Offer {
  const offers = listOffers();
  if (offers.some((o) => o.id === offer.id)) throw new Error(`offer ${offer.id} already exists`);
  offers.push(offer);
  writeFileSync(OFFERS_FILE, JSON.stringify(offers, null, 2));
  return offer;
}
