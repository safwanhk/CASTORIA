"use client";

import Link from "next/link";
import { ArrowRight, Coffee, Dumbbell, Martini, Sofa } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { FloorScene } from "@/components/home/FloorScene";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

type Guest = { id: string; says: string };

/** Top floor first, in the same order as the texts in the CMS. */
const FLOORS: { level: number; look: string; Icon: typeof Coffee; guests: [Guest, Guest] }[] = [
  {
    level: 3,
    look: "sky",
    Icon: Martini,
    guests: [
      { id: "mog", says: "Sunglasses stay on. Even at night." },
      { id: "popcat", says: "Pop. That's my drink order." },
    ],
  },
  {
    level: 2,
    look: "villa",
    Icon: Sofa,
    guests: [
      { id: "chillguy", says: "Best seat in the house. Not moving." },
      { id: "wif", says: "The hat heard everything." },
    ],
  },
  {
    level: 1,
    look: "gym",
    Icon: Dumbbell,
    guests: [
      { id: "doge", says: "Much punch. Very sweat." },
      { id: "shib", says: "Round two. Bring snacks." },
    ],
  },
  {
    level: 0,
    look: "cafe",
    Icon: Coffee,
    guests: [
      { id: "pepe", says: "One rare, quiet coffee. Please." },
      { id: "bonk", says: "The sugar jar started it." },
    ],
  },
];

const TURN_MS = 3400;

/** Four floors as sliding cards: the open one shows, the rest wait as tabs. */
export function Rooms({ floors }: { floors: HomeContent["tour"]["floors"] }) {
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);
  const [speaker, setSpeaker] = useState(0);
  const deck = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.25 },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // They take turns, so only one bubble is ever up
  useEffect(() => {
    if (!inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setSpeaker((s) => 1 - s), TURN_MS);
    return () => window.clearTimeout(t);
  }, [inView, speaker, open]);

  return (
    <section id="lift" className="floors" aria-label="Rooms in the building">
      <div className="floors__deck" ref={deck} data-seen={seen} data-live={inView}>
        {FLOORS.map(({ level, look, Icon, guests }, i) => {
          const isOpen = i === open;
          const text = floors[i];
          return (
            <article
              key={level}
              className={`floor floor--${look}`}
              data-open={isOpen && seen}
              style={{ "--i": i, "--after": i > open ? 1 : 0 } as CSSProperties}
            >
              <FloorScene level={level} />
              <button
                type="button"
                className="floor__tab"
                aria-expanded={isOpen}
                aria-controls={`floor-${level}`}
                onClick={() => {
                  setOpen(i);
                  setSpeaker(0);
                }}
              >
                <Icon aria-hidden />
                <span>{text.name}</span>
              </button>

              <div className="floor__room" id={`floor-${level}`} inert={!isOpen}>
                <div className="floor__text">
                  <h2 aria-label={text.title}>
                    {text.title.split(" ").map((word, w) => (
                      <span key={w} aria-hidden style={{ "--w": w } as CSSProperties}>
                        <span>{word}</span>
                      </span>
                    ))}
                  </h2>
                  <p>{text.body}</p>
                  <Link href={`/villa?floor=${level}`} className="btn floor__go">
                    Walk around
                    <ArrowRight size={18} aria-hidden />
                  </Link>
                </div>
                <div className="floor__guests">
                  {guests.map((g, n) => (
                    <Housemate
                      key={g.id}
                      {...g}
                      talking={isOpen && speaker === n}
                      onPoint={() => setSpeaker(n)}
                    />
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Housemate({
  id,
  says,
  talking,
  onPoint,
}: Guest & { talking: boolean; onPoint: () => void }) {
  const { findCharacter, openCharacter } = useWorld();
  const { market } = useLiveMarket();
  const who = findCharacter(id);
  if (!who) return null;
  const change = (market[id] ?? MOCK_MARKET[id])?.change24h;

  return (
    <button
      type="button"
      className="floor__guest"
      data-talking={talking}
      aria-label={`${who.name} says: ${says} Open profile`}
      onClick={() => openCharacter(id)}
      onPointerEnter={onPoint}
      onFocus={onPoint}
    >
      <span className="floor__bubble">
        <span>
          {who.name}
          {change === undefined ? null : (
            <b data-up={change >= 0}>
              {change >= 0 ? "+" : ""}
              {change.toFixed(1)}%
            </b>
          )}
        </span>
        {says}
      </span>
      <span className="floor__body">
        <CastFigureImage character={who} />
      </span>
    </button>
  );
}
