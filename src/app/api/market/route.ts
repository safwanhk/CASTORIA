import { NextResponse } from "next/server";
import { MOCK_MARKET } from "@/data/market";
import type { CharacterId, MarketSnap } from "@/lib/types";

const COINGECKO_TO_CHARACTER: Record<string, CharacterId> = {
  dogecoin: "doge",
  pepe: "pepe",
  "shiba-inu": "shib",
  bonk: "bonk",
  wojak: "wojak",
  "mog-coin": "mog",
  popcat: "popcat",
  "the-black-bull": "ansem",
  "official-trump": "trump",
  dogwifcoin: "wif",
  "chill-guy": "chillguy",
  "the-white-whale": "whale",
};

const COINGECKO_URL = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${Object.keys(
  COINGECKO_TO_CHARACTER,
).join(",")}&price_change_percentage=1h,24h,7d&sparkline=true`;

/** Pistacio only trades on Solana, so its quote comes from DEX Screener. */
const PISTACIO_URL =
  "https://api.dexscreener.com/tokens/v1/solana/FZqdw6oSDCbHtKYxmhnfbi97SnyVy8jaYpdCoMrrjKa2";

const SPARK_POINTS = 42;

const FETCH_TIMEOUT_MS = 4_000;
const CACHE_TTL_MS = 60_000;
const FALLBACK_CACHE_TTL_MS = 20_000;
const CACHE_CONTROL_HEADER =
  "public, s-maxage=60, stale-while-revalidate=120";

export type MarketSource = "live" | "fallback";

export interface MarketApiResponse {
  market: Record<CharacterId, MarketSnap>;
  source: MarketSource;
  updatedAt: string;
}

interface CacheEntry {
  data: MarketApiResponse;
  expiresAt: number;
}

let memoryCache: CacheEntry | null = null;

function cloneMockMarket(): Record<CharacterId, MarketSnap> {
  const cloned: Record<CharacterId, MarketSnap> = {};
  for (const [id, snap] of Object.entries(MOCK_MARKET)) {
    cloned[id] = { ...snap };
  }
  return cloned;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const optional = (v: unknown) => (isFiniteNumber(v) ? round2(v) : undefined);

function thin(prices: unknown): number[] | undefined {
  if (!Array.isArray(prices)) return undefined;
  const clean = prices.filter(isFinitePositive);
  if (clean.length < SPARK_POINTS) return undefined;
  const step = (clean.length - 1) / (SPARK_POINTS - 1);
  return Array.from({ length: SPARK_POINTS }, (_, i) => clean[Math.round(i * step)]);
}

function quote(
  base: MarketSnap,
  q: { price: unknown; h1: unknown; h24: unknown; d7?: unknown; volume: unknown; spark?: unknown },
): MarketSnap | null {
  if (!isFinitePositive(q.price) || !isFiniteNumber(q.h24)) return null;
  const change24h = round2(q.h24);
  return {
    ...base,
    price: q.price,
    change24h,
    change1h: optional(q.h1),
    change7d: optional(q.d7),
    volume24h: isFiniteNumber(q.volume) && q.volume >= 0 ? q.volume : base.volume24h,
    volatility: Math.min(0.95, Math.max(0.25, Math.abs(change24h) / 14)),
    spark7d: thin(q.spark),
    live: true,
  };
}

async function getJson(url: string): Promise<unknown> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    return res.ok ? await res.json() : null;
  } catch {
    // Timeout, network or parse error: the samples stand in
    return null;
  }
}

export async function GET(): Promise<NextResponse<MarketApiResponse>> {
  const now = Date.now();
  if (memoryCache && now < memoryCache.expiresAt) {
    return NextResponse.json(memoryCache.data, {
      headers: { "Cache-Control": CACHE_CONTROL_HEADER },
    });
  }

  const market = cloneMockMarket();
  let updatedCount = 0;
  const put = (id: CharacterId, q: Parameters<typeof quote>[1]) => {
    const next = market[id] && quote(market[id], q);
    if (!next) return;
    market[id] = next;
    updatedCount += 1;
  };

  const [coins, pairs] = await Promise.all([getJson(COINGECKO_URL), getJson(PISTACIO_URL)]);

  for (const c of Array.isArray(coins) ? coins : []) {
    if (!isRecord(c) || typeof c.id !== "string") continue;
    const id = COINGECKO_TO_CHARACTER[c.id];
    if (!id) continue;
    put(id, {
      price: c.current_price,
      h1: c.price_change_percentage_1h_in_currency,
      h24: c.price_change_percentage_24h_in_currency,
      d7: c.price_change_percentage_7d_in_currency,
      volume: c.total_volume,
      spark: isRecord(c.sparkline_in_7d) ? c.sparkline_in_7d.price : undefined,
    });
  }

  // The pool with the most money in it sets the price
  const liquidity = (p: Record<string, unknown>) =>
    isRecord(p.liquidity) && isFiniteNumber(p.liquidity.usd) ? p.liquidity.usd : 0;
  const pool = (Array.isArray(pairs) ? pairs : [])
    .filter(isRecord)
    .sort((x, y) => liquidity(y) - liquidity(x))[0];
  if (pool && isRecord(pool.priceChange)) {
    put("pistacio", {
      price: Number(pool.priceUsd),
      h1: pool.priceChange.h1,
      h24: pool.priceChange.h24,
      volume: isRecord(pool.volume) ? pool.volume.h24 : undefined,
    });
  }

  const source: MarketSource = updatedCount >= 3 ? "live" : "fallback";
  const result: MarketApiResponse = {
    market,
    source,
    updatedAt: new Date().toISOString(),
  };

  memoryCache = {
    data: result,
    expiresAt:
      Date.now() + (source === "live" ? CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS),
  };

  return NextResponse.json(result, {
    headers: { "Cache-Control": CACHE_CONTROL_HEADER },
  });
}
