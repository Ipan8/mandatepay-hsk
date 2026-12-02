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
    title: "Riset pasar HSK",
    description: "Ringkasan pasar HSK Chain: TVL, pool HSKSwap, dan aktivitas chain 24 jam.",
    price: "1000000",
    priceDisplay: "1.00 TEST USDT",
    token: TEST_USDT,
    payee: "0x000000000000000000000000000000000000cafe",
    expiry: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  },
  {
    id: "offer-doc-summary",
    sellerAgent: "hsk-docs-agent",
    title: "Ringkasan dokumen",
    description: "Ringkasan 1 dokumen (maks 10 halaman) menjadi poin-poin kunci Bahasa Indonesia.",
    price: "500000",
    priceDisplay: "0.50 TEST USDT",
    token: TEST_USDT,
    payee: "0x000000000000000000000000000000000000d0c1",
    expiry: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  },
  {
    id: "offer-price-monitor",
    sellerAgent: "hsk-price-agent",
    title: "Monitoring harga",
    description: "Monitoring harga HSK/USDT 24 jam dengan alert jika bergerak >5%.",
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
  mkdirSync(DATA_DIR, { recursive: true });
  cache = DEMO_OFFERS;
  writeFileSync(OFFERS_FILE, JSON.stringify(cache, null, 2));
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
