"use client";

import { FloorHero } from "@/components/building/FloorHero";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import { getFloor } from "@/data/floors";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";

export default function ObservatoryFloorPage() {
  const { characters, openCharacter } = useWorld();
  const { market, updatedAt } = useLiveMarket();
  const floor = getFloor("observatory")!;

  return (
    <div className="page-shell">
      <FloorHero floor={floor} />
      <div className="page-max">
        <h2 className="page-h2">How everyone feels right now</h2>
        <div className="grid gap-5 lg:grid-cols-2">
          {characters.map((c) => {
            const snap = market[c.id] ?? MOCK_MARKET[c.id];
            const reading = readPersonality(snap, {
              asOf: snap?.live && updatedAt ? updatedAt : MARKET_AS_OF,
              source: snap?.live ? "live" : "mock",
            });
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="mood"
                style={{ ["--color" as string]: c.color }}
              >
                <span className="mood__copy">
                  <span className="mood__name">{c.name} is</span>
                  <span className="mood__word">{reading.behavior}</span>
                  <span className="mood__meter" aria-hidden>
                    <i style={{ scale: `${reading.intensity / 100} 1` }} />
                  </span>
                  <span className="mood__line">{reading.blurb}</span>
                </span>
                <CastFigureImage character={c} />
              </button>
            );
          })}
        </div>
        <p className="mt-8 mb-0 text-[14px] text-faint">
          Moods come from each coin’s live price over the last 24 hours. Fiction
          only, never advice.
        </p>
      </div>
    </div>
  );
}
