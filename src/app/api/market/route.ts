import { connection, NextResponse } from "next/server";
import { COINS, type Coin } from "@/data/coins";
import { createLimiter } from "@/lib/rateLimit";
import { clientIp } from "@/lib/requestGuard";
import type { CharacterId, MarketSnap } from "@/lib/types";

/**
 * Live coin data for the cast. The browser only ever talks to this route.
 * Prices, moves and market caps come from DEX Screener by Solana address.
 */
const DEX = "https://api.dexscreener.com";
/** One request covers the whole cast: the endpoint takes up to 30 addresses */
const DEX_URL = `${DEX}/tokens/v1/solana/${Object.values(COINS)
  .map((c) => c.address)
  .join(",")}`;
/** What DEX Screener does not have: the last 7 days, and caps of bridged coins */
const GECKO_URL = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${Object.values(
  COINS,
)
  .map((c) => c.geckoId)
  .join(",")}&price_change_percentage=1h,24h,7d&sparkline=true`;

const FETCH_TIMEOUT_MS = 5_000;
/** Shorter than the browser's 30 s poll, so every poll can bring a new price */
const CACHE_TTL_MS = 15_000;
/** While DEX Screener is down, how long the last real prices may stand in */
const KEEP_LAST_MS = 10 * 60_000;
/** A pool with less than this in it can quote a price nobody trades at */
const THIN_POOL_USD = 1_000;
const SPARK_POINTS = 42;

export interface MarketApiResponse {
  market: Record<CharacterId, MarketSnap>;
  /** When the prices were read from DEX Screener */
  updatedAt: string;
}

type Json = Record<string, unknown>;

/** A page asks twice a minute, so this leaves room for a whole office */
const visitors = createLimiter(120, 60_000);

let last: { data: MarketApiResponse; at: number } | null = null;
let inFlight: Promise<MarketApiResponse | null> | null = null;

const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null;
const records = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isRecord) : []);
const round2 = (n: number) => Math.round(n * 100) / 100;

/** DEX Screener sends prices as text and everything else as numbers */
function num(v: unknown): number | undefined {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}
function positive(v: unknown): number | undefined {
  const n = num(v);
  return n !== undefined && n > 0 ? n : undefined;
}
function percent(...options: unknown[]): number | undefined {
  const found = options.map(num).find((n) => n !== undefined);
  return found === undefined ? undefined : round2(found);
}

const inside = (v: unknown, key: string) => (isRecord(v) ? v[key] : undefined);
const poolSize = (pair: Json) => num(inside(pair.liquidity, "usd")) ?? 0;

/** The deepest pool that sells this exact token and has a price */
function bestPair(pairs: Json[], address: string): Json | undefined {
  return pairs
    .filter((p) => inside(p.baseToken, "address") === address && positive(p.priceUsd))
    .sort((a, b) => poolSize(b) - poolSize(a))[0];
}

function thin(prices: unknown): number[] | undefined {
  if (!Array.isArray(prices)) return undefined;
  const clean = prices.map(positive).filter((n) => n !== undefined);
  if (clean.length < SPARK_POINTS) return undefined;
  const step = (clean.length - 1) / (SPARK_POINTS - 1);
  return Array.from({ length: SPARK_POINTS }, (_, i) => clean[Math.round(i * step)]);
}

/** Null on a timeout, network error, bad status or unreadable answer */
async function getJson(url: string, init: RequestInit): Promise<unknown> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
      ...init,
    });
    if (res.ok) return await res.json();
    console.warn(`[market] ${new URL(url).host} answered ${res.status}`);
  } catch (error) {
    console.warn(`[market] ${new URL(url).host} failed:`, error);
  }
  return null;
}

function toSnap(coin: Coin, pair: Json, gecko: Json | undefined): MarketSnap | null {
  const price = positive(pair.priceUsd);
  if (!price) return null;
  const change24h = percent(
    inside(pair.priceChange, "h24"),
    gecko?.price_change_percentage_24h_in_currency,
  );
  return {
    symbol: coin.symbol,
    price,
    marketCap: positive(coin.bridged ? gecko?.market_cap : pair.marketCap),
    change24h,
    change1h: percent(
      inside(pair.priceChange, "h1"),
      gecko?.price_change_percentage_1h_in_currency,
    ),
    change7d: percent(gecko?.price_change_percentage_7d_in_currency),
    volume24h: num(gecko?.total_volume) ?? num(inside(pair.volume, "h24")) ?? 0,
    volatility: Math.min(0.95, Math.max(0.25, Math.abs(change24h ?? 0) / 14)),
    spark7d: thin(inside(gecko?.sparkline_in_7d, "price")),
  };
}

async function readMarket(): Promise<MarketApiResponse | null> {
  const [dex, history] = await Promise.all([
    getJson(DEX_URL, { cache: "no-store" }),
    getJson(GECKO_URL, { next: { revalidate: 300 } }),
  ]);
  const pairs = records(dex);
  const byGeckoId = new Map(records(history).map((c) => [c.id, c]));

  const found = await Promise.all(
    Object.entries(COINS).map(async ([id, coin]) => {
      let pair = bestPair(pairs, coin.address);
      if (pair && poolSize(pair) < THIN_POOL_USD) {
        // The endpoint names one pool per token, and sometimes a nearly empty one
        const all = await getJson(`${DEX}/token-pairs/v1/solana/${coin.address}`, {
          cache: "no-store",
        });
        pair = bestPair([pair, ...records(all)], coin.address);
      }
      return [id, pair ? toSnap(coin, pair, byGeckoId.get(coin.geckoId)) : null] as const;
    }),
  );

  const market: Record<CharacterId, MarketSnap> = {};
  for (const [id, snap] of found) if (snap) market[id] = snap;
  return Object.keys(market).length
    ? { market, updatedAt: new Date().toISOString() }
    : null;
}

export async function GET(request: Request) {
  await connection();

  const wait = visitors.take(clientIp(request.headers));
  if (wait) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(wait) } },
    );
  }

  if (!last || Date.now() - last.at >= CACHE_TTL_MS) {
    // Visitors who arrive together share one trip to DEX Screener
    inFlight ??= readMarket().finally(() => {
      inFlight = null;
    });
    const data = await inFlight;
    if (data) last = { data, at: Date.now() };
  }

  if (!last || Date.now() - last.at > KEEP_LAST_MS) {
    return NextResponse.json(
      { error: "Prices are not available right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(last.data, {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=15" },
  });
}
