"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { ProximityChat } from "@/components/chat/ProximityChat";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import { formatCoinPrice, formatMarketCap } from "@/components/ui/SparklinePill";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";
import { feelingFromMarket, pickMoodLine } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import { statusLabel } from "@/lib/format";

function CharacterQueryOpener() {
  const { openCharacter, world } = useWorld();
  const searchParams = useSearchParams();
  const openedRef = useRef<string | null>(null);

  useEffect(() => {
    const cId = searchParams?.get("c");
    if (!cId || openedRef.current === cId) return;
    const exists = world.characters.some((ch) => ch.id === cId);
    if (exists) {
      openedRef.current = cId;
      openCharacter(cId);
    }
  }, [searchParams, world.characters, openCharacter]);

  return null;
}

export default function CharactersPage() {
  const { zoneCharacters, zone, openCharacter, world } = useWorld();
  const talk = useTalkOptional();
  const { market, source } = useLiveMarket();
  const list = zoneCharacters;

  return (
    <div className="page-shell">
      <Suspense fallback={null}>
        <CharacterQueryOpener />
      </Suspense>
      <PageHeader
        title="Characters"
        blurb="Everyone in the house, and how today's price is treating them. Pick one to meet them in 3D."
        cast={["popcat", "doge", "chillguy"]}
        showRooms
      />

      {list.length === 0 ? (
        <EmptyState
          title={
            zone === "open-floor"
              ? world.site.emptyOpenFloor
              : zone === "afterglow"
                ? world.site.emptyAfterglow
                : "No residents here"
          }
          body="Pitch a community character when you’re ready."
          action={{ href: "/enter", label: world.site.navEnter }}
        />
      ) : (
        <div className="page-max mates">
          {list.map((c) => {
            const snap = market[c.id];
            const change = snap?.change24h;
            return (
              <button
                key={c.id}
                type="button"
                className="mate"
                style={{ ["--color" as string]: c.color }}
                onClick={() => {
                  openCharacter(c.id);
                  talk?.openTalk(c.id);
                }}
              >
                <CastFigureImage character={c} />
                <span className="mate__status">{statusLabel(c.status)}</span>
                <span className="mate__name">{c.name}</span>
                <span className="mate__price">
                  {snap
                    ? formatCoinPrice(snap.price)
                    : source === "loading"
                      ? "Loading price…"
                      : "No price right now"}
                  {change !== undefined ? (
                    <>
                      {" "}
                      <b data-up={change >= 0}>
                        {change >= 0 ? "+" : ""}
                        {change.toFixed(1)}%
                      </b>
                    </>
                  ) : null}
                  <small>MC {snap?.marketCap ? formatMarketCap(snap.marketCap) : "—"}</small>
                </span>
                <span className="mate__line">
                  {snap
                    ? pickMoodLine(c.id, c.name, feelingFromMarket(snap), change)
                    : c.tagline}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {zone === "open-floor" && list.length > 0 ? (
        <p className="page-max mt-8 text-[13px] text-[var(--faint)]">
          Want in?{" "}
          <Link
            href="/enter"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Pitch a legend
          </Link>
        </p>
      ) : null}

      <ProximityChat />
    </div>
  );
}
