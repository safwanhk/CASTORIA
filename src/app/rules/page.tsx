"use client";

import Link from "next/link";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

export default function RulesPage() {
  const { world } = useWorld();

  return (
    <div className="page-shell">
      <PageHeader
        title={world.site.navRules}
        blurb={`${world.site.siteName} builds living rooms for internet legends. You watch; the house holds the drama.`}
        cast={["wojak", "chillguy", "popcat"]}
      />

      <div className="page-max grid gap-16 lg:grid-cols-[1fr_340px]">
        <section>
          <h2 className="page-h2">House rules</h2>
          <ol className="m-0 grid list-none p-0">
            {world.rules.map((r, i) => (
              <li
                key={r.id}
                className="grid grid-cols-[2.6rem_1fr] gap-4 border-t border-[var(--line2)] py-6 sm:grid-cols-[4rem_1fr]"
              >
                <b className="font-display text-[1.7rem] text-[var(--lamp)]">{i + 1}</b>
                <div>
                  <h3 className="m-0 text-[18px] font-semibold">{r.title}</h3>
                  <p className="mt-2 mb-0 max-w-[60ch] text-[15.5px] text-[var(--dim)]">{r.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="tile h-fit p-7 lg:sticky lg:top-[88px]">
          <h2 className="font-display m-0 text-[1.5rem] font-bold">Every floor is a stage</h2>
          <p className="mt-3 mb-6 text-[15px] text-[var(--dim)]">
            Material, light and story are built together, so the drama has somewhere to go.
          </p>
          <Link href="/building" className="btn btn--solid">
            Explore the tower
          </Link>
        </aside>
      </div>

      <p className="page-max mt-14 text-[14px] text-[var(--faint)]">
        {world.site.mockBadge}{" "}
        <Link href="/admin" className="underline hover:text-[var(--text)]">
          Admin
        </Link>
      </p>
    </div>
  );
}
