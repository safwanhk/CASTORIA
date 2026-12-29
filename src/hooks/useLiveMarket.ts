"use client";

import { useSyncExternalStore } from "react";
import { setCurrentMarket } from "@/data/market";
import type { CharacterId, MarketSnap } from "@/lib/types";

/** "offline" means no prices, or the last ones are too old to call live */
export type LiveMarketSource = "loading" | "live" | "offline";

export interface LiveMarketState {
  /** Only real quotes. A coin without one is simply not in here. */
  market: Partial<Record<CharacterId, MarketSnap>>;
  source: LiveMarketSource;
  updatedAt: string | null;
}

const POLL_MS = 30_000;
/** Until the first prices arrive, ask again sooner */
const RETRY_MS = 10_000;
const REQUEST_TIMEOUT_MS = 12_000;
/** Older than this and the prices stay up, but are no longer called live */
const LIVE_FOR_MS = 3 * 60_000;

const INITIAL_STATE: LiveMarketState = { market: {}, source: "loading", updatedAt: null };

// One poll for the whole page, however many components show a price
let state = INITIAL_STATE;
let timer: number | undefined;
let askedAt = 0;
let asking = false;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSnap(value: unknown): value is MarketSnap {
  return (
    isRecord(value) &&
    typeof value.symbol === "string" &&
    typeof value.price === "number" &&
    value.price > 0 &&
    typeof value.volume24h === "number" &&
    typeof value.volatility === "number"
  );
}

async function fetchMarket(): Promise<Pick<LiveMarketState, "market" | "updatedAt"> | null> {
  try {
    const res = await fetch("/api/market", {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    if (!isRecord(json) || !isRecord(json.market) || typeof json.updatedAt !== "string") return null;
    const market: LiveMarketState["market"] = {};
    for (const [id, snap] of Object.entries(json.market)) if (isSnap(snap)) market[id] = snap;
    return { market, updatedAt: json.updatedAt };
  } catch {
    return null;
  }
}

async function poll() {
  window.clearTimeout(timer);
  if (asking) return;
  asking = true;
  askedAt = Date.now();
  // A failed poll keeps the last real prices on screen
  const next = (await fetchMarket()) ?? state;
  asking = false;

  const age = next.updatedAt ? Date.now() - Date.parse(next.updatedAt) : Infinity;
  const source = age < LIVE_FOR_MS ? "live" : "offline";
  if (next.updatedAt !== state.updatedAt || source !== state.source) {
    state = { market: next.market, updatedAt: next.updatedAt, source };
    if (state.updatedAt) setCurrentMarket(state.market, state.updatedAt);
    listeners.forEach((l) => l());
  }
  if (listeners.size) schedule();
}

function schedule() {
  window.clearTimeout(timer);
  const wait = state.updatedAt ? POLL_MS : RETRY_MS;
  timer = window.setTimeout(() => {
    // A hidden tab stops asking and catches up when it is looked at again
    if (!document.hidden) void poll();
  }, Math.max(0, askedAt + wait - Date.now()));
}

function onVisible() {
  if (!document.hidden) schedule();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisible);
    schedule();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearTimeout(timer);
    }
  };
}

export function useLiveMarket(): LiveMarketState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL_STATE,
  );
}
