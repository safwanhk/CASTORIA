"use client";

import { Versus } from "@/components/clash/Versus";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";
import { statusLabel } from "@/lib/format";
import type { RelationEdge } from "@/lib/types";

function Pairs({ title, rows }: { title: string; rows: RelationEdge[] }) {
  const { findCharacter, openCharacter } = useWorld();
  return (
    <section className="page-max">
      <h2 className="page-h2">{title}</h2>
      <div className="grid gap-5 md:grid-cols-2">
        {rows.map((r) => {
          const a = findCharacter(r.a);
          const b = findCharacter(r.b);
          if (!a || !b) return null;
          const quotes = [
            { who: a, text: r.quoteA },
            { who: b, text: r.quoteB },
          ].filter((q) => q.text);
          return (
            <article key={`${r.a}-${r.b}-${r.status}`} className="tile overflow-hidden">
              <Versus a={a} b={b} allies />
              <div className="grid gap-4 p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-display m-0 text-[1.5rem] font-bold">
                    <button type="button" className="hover:underline" onClick={() => openCharacter(a.id)}>
                      {a.name}
                    </button>{" "}
                    &{" "}
                    <button type="button" className="hover:underline" onClick={() => openCharacter(b.id)}>
                      {b.name}
                    </button>
                  </h3>
                  <b className="text-[14px] text-[var(--lamp)]">{statusLabel(r.status)}</b>
                </div>
                {quotes.map((q) => (
                  <p key={q.who.id} className="m-0 text-[15px]">
                    <b style={{ color: `color-mix(in oklab, ${q.who.color} 65%, white)` }}>
                      {q.who.name}
                    </b>{" "}
                    “{q.text}”
                  </p>
                ))}
                <p className="m-0 text-[14px] text-[var(--faint)]">
                  {r.dates === 1 ? "1 date" : `${r.dates} dates`}
                  {r.score != null ? `, rated ${r.score}/10` : ""}
                  {r.leftAt ? `, left together ${r.leftAt}` : ""}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function CouplesPage() {
  const { couples, zone } = useWorld();
  const alumni = couples.filter((c) => c.status === "left_together");
  const current = couples.filter((c) => c.status !== "left_together");

  return (
    <div className="page-shell">
      <PageHeader
        title="Alliances"
        blurb="Who is allied, who is talking, and who will never share a season again."
        cast={["doge", "wif"]}
        showRooms
      />
      {zone === "villa" ? (
        current.length ? (
          <Pairs title="Still in the villa" rows={current} />
        ) : (
          <EmptyState
            title="No active alliances"
            body="When clashes harden into loyalty, they show up here."
          />
        )
      ) : zone === "afterglow" ? (
        alumni.length ? (
          <Pairs title="Left Castoria together" rows={alumni} />
        ) : (
          <EmptyState title="Afterglow is empty" body="Allies who leave together settle here." />
        )
      ) : (
        <EmptyState
          title="Open Floor alliances"
          body="Open Floor agents form alliances after they move in."
          action={{ href: "/enter", label: "Pitch a housemate" }}
        />
      )}
    </div>
  );
}
