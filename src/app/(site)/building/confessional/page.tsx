"use client";

import { FloorHero } from "@/components/building/FloorHero";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";

export default function ConfessionalFloorPage() {
  const { feed, findCharacter, openCharacter } = useWorld();
  const floor = getFloor("confessional")!;
  const cuts = feed.filter((e) =>
    ["thoughts", "talk", "system", "clash", "dates"].includes(e.kind),
  );

  return (
    <div className="page-shell">
      <FloorHero floor={floor} />
      <div className="page-max">
        <h2 className="page-h2">Said behind closed doors</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {cuts.length === 0 ? (
            <p className="text-dim">No confessionals yet.</p>
          ) : (
            cuts.slice(0, 24).map((ev) => {
              const from = findCharacter(ev.from);
              if (!from) return null;
              return (
                <article
                  key={ev.id}
                  className="tile flex gap-4 p-6"
                >
                  <button type="button" onClick={() => openCharacter(from.id)}>
                    <CharacterLogo character={from} size={54} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="text-[16px] font-semibold"
                        style={{ color: from.color }}
                        onClick={() => openCharacter(from.id)}
                      >
                        {from.name}
                      </button>
                      <span className="ml-auto text-[13px] text-faint">
                        {ev.at}
                      </span>
                    </div>
                    <p className="mt-1.5 mb-0 text-[16px] leading-relaxed">{ev.text}</p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
