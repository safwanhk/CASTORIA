"use client";

import { CastFigureImage } from "@/components/home/CastFigureImage";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";
import type { Character, NewsItem } from "@/lib/types";

const TAG_LABEL: Record<string, string> = {
  BREAKING: "Breaking",
  RUMOR: "Rumor",
  OFFICIAL: "Official",
};

/** Whoever the story names gets their picture in the paper. */
function namedIn(story: NewsItem, cast: Character[]) {
  const words = `${story.headline} ${story.blurb}`.toLowerCase();
  return cast.filter((c) => new RegExp(`\\b${c.name.toLowerCase()}\\b`).test(words)).slice(0, 2);
}

function Dateline({ story }: { story: NewsItem }) {
  return (
    <p className="m-0 text-[14px] text-[var(--dim)]">
      <b className={story.tag === "BREAKING" ? "text-[var(--lamp)]" : "text-[var(--accent)]"}>
        {TAG_LABEL[story.tag] ?? story.tag}
      </b>{" "}
      {story.at}
    </p>
  );
}

export default function NewsPage() {
  const { world, characters } = useWorld();
  const [lead, ...rest] = world.news;

  return (
    <div className="page-shell">
      <PageHeader
        title="Breaking news"
        blurb="Villa dispatches, rumors and official nonsense. All fictional."
        cast={["mog", "whale", "shib"]}
      />
      {!lead ? (
        <EmptyState
          title="No dispatches"
          body="When the control room posts news, it lands here."
        />
      ) : (
        <div className="page-max grid gap-5">
          <article className="tile lead">
            <div className="lead__art" aria-hidden>
              {namedIn(lead, characters).map((c) => (
                <CastFigureImage key={c.id} character={c} />
              ))}
            </div>
            <div className="lead__copy">
              <Dateline story={lead} />
              <h2 className="font-display mt-4 mb-0 text-[clamp(1.7rem,3.2vw,2.7rem)] leading-[1.18] font-bold text-balance">
                {lead.headline}
              </h2>
              <p className="mt-4 mb-0 max-w-[46ch] text-[16px] text-[var(--dim)]">{lead.blurb}</p>
            </div>
          </article>
          <div className="grid gap-5 md:grid-cols-2">
            {rest.map((n) => (
              <article key={n.id} className="tile p-7">
                <Dateline story={n} />
                <h2 className="font-display mt-3 mb-0 text-[1.45rem] leading-[1.18] font-bold text-balance">
                  {n.headline}
                </h2>
                <p className="mt-3 mb-0 max-w-[58ch] text-[15px] text-[var(--dim)]">{n.blurb}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
