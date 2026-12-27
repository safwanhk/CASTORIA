"use client";

import Link from "next/link";
import { FloorHero } from "@/components/building/FloorHero";
import { Versus } from "@/components/clash/Versus";
import { useWorld } from "@/context/WorldContext";
import { getFloor } from "@/data/floors";

export default function RooftopFloorPage() {
  const { couples, episodes, findCharacter, openEpisode, world } = useWorld();
  const floor = getFloor("rooftop")!;
  const alumni = couples.filter((c) => c.status === "left_together");

  return (
    <div className="page-shell">
      <FloorHero floor={floor} />
      <div className="page-max grid gap-16">
        <section>
          <h2 className="page-h2">Season highlights</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {episodes.slice(0, 3).map((ep) => {
              const a = findCharacter(ep.a);
              const b = findCharacter(ep.b);
              if (!a || !b) return null;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => openEpisode(ep.id)}
                  className="tile flex flex-col overflow-hidden text-left transition-colors hover:bg-[var(--panel2)]"
                >
                  <Versus a={a} b={b} />
                  <span className="grid gap-2 p-6">
                    <span className="font-display text-[1.3rem] font-bold">{ep.title}</span>
                    <span className="text-[15px] text-dim">{ep.rivalry ?? ep.narrative}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="page-h2">Reunion circle</h2>
          {alumni.length === 0 ? (
            <p className="m-0 text-[16px] text-dim">
              Nobody has come back yet.{" "}
              <Link href="/couples" className="text-[var(--lamp)] underline underline-offset-4">
                See who is allied
              </Link>
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {alumni.map((r) => {
                const a = findCharacter(r.a);
                const b = findCharacter(r.b);
                if (!a || !b) return null;
                return (
                  <article key={`${r.a}-${r.b}`} className="tile overflow-hidden">
                    <Versus a={a} b={b} allies />
                    <div className="p-6">
                      <h3 className="font-display m-0 text-[1.3rem] font-bold">
                        {a.name} & {b.name}
                      </h3>
                      {r.leftAt ? (
                        <p className="mt-2 mb-0 text-[15px] text-dim">Left together {r.leftAt}</p>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <p className="m-0 text-[13px] text-faint">{world.site.mockBadge}</p>
      </div>
    </div>
  );
}
