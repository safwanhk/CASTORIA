"use client";

import dynamic from "next/dynamic";
import { Avatar } from "@/components/characters/Avatar";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { ModalFrame } from "@/components/ui/primitives";
import { formatMarketCap, SparklinePill } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import { MOOD_LABEL, readPersonality } from "@/data/market";
import { statusLabel } from "@/lib/format";

const CharacterPreview3D = dynamic(
  () =>
    import("@/components/characters/CharacterPreview3D").then(
      (m) => m.CharacterPreview3D,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 grid place-items-center bg-[#120a34] text-[13px] text-[var(--dim)]">
        Loading 3D…
      </div>
    ),
  },
);

export function CharacterModal() {
  const { selectedId, closeCharacter, openCharacter, findCharacter, couples } =
    useWorld();
  const { market: prices, source, updatedAt } = useLiveMarket();
  const c = selectedId ? findCharacter(selectedId) : null;

  if (!c) return null;

  const market = prices[c.id];
  const reading = readPersonality(market, {
    asOf: updatedAt ?? undefined,
    characterId: c.id,
    characterName: c.name,
  });
  const mood = reading.mood;
  const rels = couples.filter((e) => e.a === c.id || e.b === c.id);

  return (
    <ModalFrame
      open
      onClose={closeCharacter}
      labelledBy="character-modal-title"
      className="grid max-h-[min(900px,100%)] w-[min(980px,100%)] overflow-hidden bg-[var(--panel)] max-[980px]:grid-cols-1 max-[980px]:overflow-y-auto min-[981px]:grid-cols-[420px_1fr] min-[981px]:grid-rows-[minmax(0,1fr)]"
    >
        <button
          type="button"
          className="absolute top-3 right-3 z-[2] grid h-11 w-11 place-items-center rounded-full bg-[rgba(11,8,32,0.8)] text-white transition-colors hover:bg-black"
          aria-label="Close"
          onClick={closeCharacter}
        >
          ✕
        </button>

        <div className="relative min-h-[340px] overflow-hidden bg-[#120a34] max-[980px]:h-[min(78vw,500px)]">
          <CharacterPreview3D key={c.id} character={c} />
          <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-[1] bg-gradient-to-t from-[#0b0820] via-[#0b0820]/60 to-transparent p-5 pt-24">
            <div className="mb-3">
              <CharacterLogo character={c} size={42} rounded="full" />
            </div>
            <div
              id="character-modal-title"
              className="font-display text-[30px] font-semibold tracking-[-0.03em] leading-[1.05]"
            >
              {c.name}
            </div>
            <div className="text-[var(--dim)]">
              {c.archetype ?? `${c.madeBy}'s chaos gremlin`}
            </div>
            <div className="mt-1.5 text-[14px] text-[var(--lamp)]">
              ${c.ticker}, generation {c.gen}
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-[18px] overflow-y-auto px-6 py-[22px]">
          <div className="flex items-center gap-2 text-[13px] text-dim">
            <span className="h-2 w-2 rounded-full bg-good" />
            {statusLabel(c.status)} · {c.room.replace("-", " ")}
          </div>
          <div className="text-[19px] font-medium tracking-[-0.015em] leading-[1.3]">
            {c.tagline}
          </div>

          {c.personality ? (
            <section>
              <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
                Personality
              </h4>
              <p className="m-0">{c.personality}</p>
            </section>
          ) : null}

          {c.storyline ? (
            <section>
              <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
                Current storyline
              </h4>
              <p className="m-0">{c.storyline}</p>
            </section>
          ) : null}

          <section
            className="rounded-[14px] border px-3.5 py-3"
            style={{
              borderColor: `${reading.feelingColor}55`,
              background: `${reading.feelingColor}12`,
            }}
          >
            <h4 className="mb-2 text-[13px] font-semibold text-faint">
              How the chart feels today
            </h4>
            {market ? (
              <div className="mb-3">
                <SparklinePill
                  id={c.id}
                  name={c.name}
                  ticker={c.ticker}
                  price={market.price}
                  changePct={market.change24h}
                  points={market.spark7d ?? []}
                  caption={market.spark7d ? "last 7 days" : undefined}
                  density="modal"
                  expandable
                  avatar={
                    <CharacterLogo character={c} size={36} rounded="full" />
                  }
                />
              </div>
            ) : null}
            <p className="m-0 text-[22px] leading-none">
              {reading.emoji}{" "}
              <span
                className="text-[16px] font-semibold tracking-[-0.02em] capitalize"
                style={{ color: reading.feelingColor }}
              >
                {reading.feelingLabel}
              </span>
            </p>
            <p className="mt-2 mb-0 font-hand text-[14px] leading-snug text-text">
              “{reading.line}”
            </p>
            <p className="mt-2 mb-0 text-[13px] text-dim">
              <span className="text-text">{reading.behavior}</span>
              {" · "}
              <span className="uppercase">{MOOD_LABEL[mood]}</span>
              {market?.change24h !== undefined ? (
                <>
                  {" · "}
                  {market.symbol} {market.change24h >= 0 ? "+" : ""}
                  {market.change24h.toFixed(1)}% (24h)
                </>
              ) : null}
              {market?.marketCap ? <> · Market cap {formatMarketCap(market.marketCap)}</> : null}
            </p>
            <p className="mt-1 mb-0 text-[12px] text-faint">{reading.blurb}</p>
            <p className="mt-1 mb-0 text-[12px] text-faint">
              {market
                ? `${source === "live" ? "Live price" : "Last known price"} · as of ${new Date(reading.asOf).toUTCString()}`
                : source === "loading"
                  ? "Loading price…"
                  : "Price not available right now"}
              {" "}· never advice
            </p>
          </section>

          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              About me
            </h4>
            <p>{c.about}</p>
          </section>
          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              Looking for
            </h4>
            <p>{c.lookingFor}</p>
          </section>

          <section className="grid gap-2">
            {c.prompts.map((p) => (
              <div
                key={p.q}
                className="rounded-xl border border-line bg-panel2 px-4 py-3.5"
              >
                <div className="text-[12px] text-dim">{p.q}</div>
                <div className="mt-1 font-hand text-[16px] font-medium tracking-[-0.01em] leading-snug">
                  {p.a}
                </div>
              </div>
            ))}
          </section>

          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              Into
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {c.into.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-line2 px-2.5 py-1 text-[12.5px] text-[#d6d9dd]"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              Dealbreakers
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {c.dealbreakers.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-line2 px-2.5 py-1 text-[12.5px] text-dim"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              Perfect stage
            </h4>
            <p>{c.perfectDate}</p>
          </section>

          <section>
            <h4 className="mb-1.5 text-[13px] font-semibold text-faint">
              Alliances & rivalries
            </h4>
            <div className="grid gap-2">
              {rels.map((r) => {
                const otherId = r.a === c.id ? r.b : r.a;
                const other = findCharacter(otherId);
                if (!other) return null;
                return (
                  <div
                    key={`${r.a}-${r.b}`}
                    className="grid grid-cols-[1fr_auto_auto] items-center gap-2.5 text-[13px]"
                  >
                    <button
                      type="button"
                      className="flex items-center gap-2 text-left"
                      onClick={() => openCharacter(other.id)}
                    >
                      <Avatar character={other} size={22} />
                      <span className="font-medium">{other.name}</span>
                      <span className="rounded-full border border-line2 px-2 py-0.5 font-mono text-[10px] text-dim uppercase">
                        {statusLabel(r.status)}
                      </span>
                    </button>
                    <span className="relative inline-block h-1 w-[70px] overflow-hidden rounded bg-line">
                      <i
                        className="absolute top-0 h-full bg-accent"
                        style={{
                          left: "50%",
                          width: `${Math.min(100, (r.dates + 1) * 25)}%`,
                        }}
                      />
                    </span>
                    <span className="font-mono text-[11px] text-dim">
                      {r.dates} encounters
                    </span>
                  </div>
                );
              })}
              {rels.length === 0 && (
                <p className="text-faint">No plotlines yet. The villa is watching.</p>
              )}
            </div>
          </section>
        </div>
    </ModalFrame>
  );
}
