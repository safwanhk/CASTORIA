"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { formatCoinPrice, formatMarketCap, Sparkline } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { feelingFromMarket, pickMoodLine } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";
import type { MarketSnap } from "@/lib/types";

const RANGES = [
  { id: "1h", label: "1H", words: "last hour" },
  { id: "24h", label: "24H", words: "last 24 hours" },
  { id: "7d", label: "7D", words: "last 7 days" },
] as const;
type Range = (typeof RANGES)[number]["id"];

function changeIn(snap: MarketSnap | undefined, range: Range) {
  if (range === "1h") return snap?.change1h;
  if (range === "7d") return snap?.change7d;
  return snap?.change24h;
}

function signed(n: number) {
  const s = n.toFixed(1);
  return s === "0.0" || s === "-0.0" ? "0.0%" : `${n > 0 ? "+" : ""}${s}%`;
}

/** How long to wait for prices before the chart opens without them */
const PATIENCE_MS = 2500;

/**
 * The cast as a live chart. Everyone stands on their own candle, worst day on
 * the left and best on the right, and they trade places when prices move.
 */
export function CastLineup({ title, body, ids }: HomeContent["cast"]) {
  const { findCharacter, openCharacter } = useWorld();
  const { market, source, updatedAt } = useLiveMarket();
  const [range, setRange] = useState<Range>("24h");
  const [picked, setPicked] = useState<string | null>(null);
  const [waited, setWaited] = useState(false);
  const chart = useRef<HTMLDivElement>(null);
  const wasPicked = useRef(false);
  const seen = useInView(chart, { once: true, amount: 0.3 });
  const awake = useInView(chart);

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), PATIENCE_MS);
    return () => clearTimeout(t);
  }, []);

  const cast = ids
    .map(findCharacter)
    .filter((c) => c != null)
    .map((c) => {
      // Without a price a housemate has no change either, and stands at flat
      const snap = market[c.id];
      return { c, snap, change: changeIn(snap, range) };
    });
  if (!cast.length) return null;

  const ranked = [...cast].sort((a, b) => (a.change ?? 0) - (b.change ?? 0));
  const place = new Map(ranked.map((r, i) => [r.c.id, i]));
  // Mostly a staircase by rank, with the size of the move bending each step.
  // Square root keeps small moves readable next to a big one.
  const soft = (n = 0) => Math.sign(n) * Math.sqrt(Math.abs(n));
  const low = soft(ranked[0].change);
  const reach = soft(ranked[ranked.length - 1].change) - low || 1;
  const steps = Math.max(1, ranked.length - 1);
  const levels = ranked.map((r, i) => (0.7 * i) / steps + (0.3 * (soft(r.change) - low)) / reach);
  // The flat line runs between the last red candle and the first that isn't
  const firstUp = ranked.findIndex((r) => (r.change ?? 0) >= 0);
  const flat = firstUp > 0 ? (levels[firstUp - 1] + levels[firstUp]) / 2 : null;
  const best = ranked[ranked.length - 1];
  const star = cast.find((r) => r.c.id === picked) ?? best;
  const words = RANGES.find((r) => r.id === range)!.words;
  const open = seen && (updatedAt != null || waited);
  const up = (star.change ?? 0) >= 0;

  return (
    <section
      id="cast"
      className="cast"
      aria-labelledby="cast-title"
      style={{ ["--star" as string]: star.c.color, ["--count" as string]: cast.length }}
    >
      <header className="cast__head">
        <h2 id="cast-title">{title}</h2>
        <p>{body}</p>
        <div className="seg" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === range}
              aria-label={`Rank by the ${r.words}`}
              onClick={() => {
                setRange(r.id);
                setPicked(null);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </header>

      <div
        ref={chart}
        className="cast__chart"
        data-open={open}
        data-awake={awake}
        role="group"
        aria-label={`Housemates ranked by price change, ${words}`}
      >
        <div className="cast__scroll">
          {flat != null ? (
            <div className="cast__flat" style={{ ["--level" as string]: flat.toFixed(3) }} aria-hidden>
              <span>0%</span>
            </div>
          ) : null}
          {cast.map(({ c, snap, change }) => {
            const rank = place.get(c.id)!;
            const tone = !change || signed(change) === "0.0%" ? "flat" : change > 0 ? "up" : "down";
            return (
              <button
                key={c.id}
                type="button"
                className="candle"
                data-tone={tone}
                data-mood={snap && change != null ? feelingFromMarket(snap) : "chill"}
                data-star={c.id === star.c.id}
                aria-label={`${c.name}, ${change == null ? "no price for this range" : signed(change)}. Open profile`}
                style={{
                  ["--rank" as string]: rank,
                  ["--from-best" as string]: cast.length - 1 - rank,
                  ["--level" as string]: levels[rank].toFixed(3),
                }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(c.id)}
                onPointerDown={() => {
                  wasPicked.current = star.c.id === c.id;
                }}
                onFocus={() => setPicked(c.id)}
                onClick={(e) => {
                  // A tap picks first and opens second; mouse and keys already picked
                  if (e.detail === 0 || wasPicked.current) openCharacter(c.id);
                  else setPicked(c.id);
                }}
              >
                <span className="candle__ride">
                  <span className="candle__body">
                    <span className="candle__figure">
                      <CastFigureImage character={c} />
                    </span>
                    <span className="candle__top" />
                    <b>{change == null ? "No data" : signed(change)}</b>
                    <CharacterLogo character={c} size={30} rounded="full" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="cast__bar">
        <div className="cast__who">
          <h3>{star.c.name}</h3>
          <p>
            {star.snap ? `$${star.c.ticker} ${formatCoinPrice(star.snap.price)} ` : `$${star.c.ticker} `}
            {star.change != null ? <b data-up={up}>{signed(star.change)}</b> : null}
            {star.snap?.marketCap ? <> · MC {formatMarketCap(star.snap.marketCap)}</> : null}
          </p>
        </div>
        {star.snap?.spark7d ? (
          <figure className="cast__spark">
            <Sparkline
              points={star.snap.spark7d}
              positive={(star.snap.change7d ?? 0) >= 0}
              width={150}
              height={44}
              idSuffix={`cast-${star.c.id}`}
            />
            <figcaption>7 days</figcaption>
          </figure>
        ) : null}
        <blockquote>
          {star.snap && star.change != null
            ? pickMoodLine(star.c.id, star.c.name, feelingFromMarket(star.snap), star.snap.change24h)
            : star.c.tagline}
        </blockquote>
        <div className="cast__more">
          <button type="button" className="btn btn--solid" onClick={() => openCharacter(star.c.id)}>
            Open profile
          </button>
          <Link href="/characters" className="btn btn--ghost">
            See everyone
          </Link>
        </div>
      </div>
      <p className="cast__note">
        {source === "live"
          ? `Live prices, ${words}.`
          : source === "loading"
            ? "Loading live prices…"
            : updatedAt
              ? "Live prices are paused. These are the last ones we got."
              : "Live prices are not available right now."}{" "}
        Not financial advice.
      </p>
    </section>
  );
}
