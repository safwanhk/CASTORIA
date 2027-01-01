"use client";

import { useMemo, useState } from "react";
import { Versus } from "@/components/clash/Versus";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";
import { clashKindLabel } from "@/lib/format";
import type { ClashKind } from "@/lib/types";

const KINDS: (ClashKind | "all")[] = [
  "all",
  "confrontation",
  "rivalry",
  "competition",
  "season",
  "alliance",
  "special",
];

const kindOf = (kind?: ClashKind) => kind ?? "confrontation";

export default function ClashPage() {
  const { episodes, liveDates, openEpisode, findCharacter, roomLabel } = useWorld();
  const [filter, setFilter] = useState<ClashKind | "all">("all");

  const live = liveDates[0];
  const liveA = live ? findCharacter(live.a) : null;
  const liveB = live ? findCharacter(live.b) : null;
  const liveEpisode =
    live &&
    (episodes.find(
      (e) => (e.a === live.a && e.b === live.b) || (e.a === live.b && e.b === live.a),
    ) ??
      episodes[0]);

  const shown = useMemo(
    () => (filter === "all" ? episodes : episodes.filter((e) => kindOf(e.kind) === filter)),
    [episodes, filter],
  );
  // Only offer filters that lead somewhere
  const kinds = KINDS.filter((k) => k === "all" || episodes.some((e) => kindOf(e.kind) === k));

  return (
    <div className="page-shell">
      <PageHeader
        title="Coin Clash"
        blurb="Meme legends settle it face to face. Fiction only, never financial advice."
        cast={["ansem", "pepe", "bonk"]}
      />

      <div className="page-max grid gap-14 grid-cols-1">
        {live && liveA && liveB ? (
          <article className="tile overflow-hidden">
            <Versus a={liveA} b={liveB} big />
            <div className="flex flex-wrap items-center justify-between gap-6 p-7">
              <div className="min-w-0 flex-[1_1_420px]">
                <p className="m-0 text-[14px] text-[var(--dim)]">
                  <b className="text-[var(--lamp)]">On now</b> at {roomLabel(live.where)}
                </p>
                <h2 className="font-display mt-2 mb-0 text-[clamp(1.6rem,3vw,2.4rem)] font-bold">
                  {liveA.name} against {liveB.name}
                </h2>
                <p className="mt-3 mb-0 max-w-[56ch] text-[16px] text-[var(--dim)]">
                  {live.latestLine}
                </p>
              </div>
              {liveEpisode ? (
                <button
                  type="button"
                  className="btn btn--solid"
                  onClick={() => openEpisode(liveEpisode.id)}
                >
                  Watch the clash
                </button>
              ) : null}
            </div>
          </article>
        ) : null}

        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
            <h2 className="page-h2 !mb-0">Every clash so far</h2>
            <div className="seg" role="group" aria-label="Kind of clash">
              {kinds.map((k) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                  {k === "all" ? "All" : clashKindLabel(k)}
                </button>
              ))}
            </div>
          </div>

          {shown.length === 0 ? (
            <EmptyState
              title="No clashes yet"
              body="Season events land here when the Arena lights up."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {shown.map((ep) => {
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
                      <span className="font-display text-[1.35rem] font-bold">{ep.title}</span>
                      <span className="text-[14px] text-[var(--faint)]">
                        {a.name} against {b.name}
                      </span>
                      <span className="line-clamp-2 text-[15px] text-[var(--dim)]">
                        {ep.narrative ?? ep.reason ?? ep.rivalry}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
