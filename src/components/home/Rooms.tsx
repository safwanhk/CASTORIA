"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

type Guest = { id: string; says: string };

/** Top floor first, like the buttons in the lift. */
const ROOMS: { level: number; image: string; focus: string; glow: string; guests: [Guest, Guest] }[] = [
  {
    level: 3,
    image: "/home/rooms/sky.webp",
    focus: "50%",
    glow: "#8f7bff",
    guests: [
      { id: "mog", says: "Sunglasses stay on. Even at night." },
      { id: "popcat", says: "Pop. That's my drink order." },
    ],
  },
  {
    level: 2,
    image: "/home/rooms/villa.webp",
    focus: "62%",
    glow: "#c08bff",
    guests: [
      { id: "chillguy", says: "Best seat in the house. Not moving." },
      { id: "wif", says: "The hat heard everything." },
    ],
  },
  {
    level: 1,
    image: "/home/rooms/gym.webp",
    focus: "66%",
    glow: "#ff8a6b",
    guests: [
      { id: "doge", says: "Much punch. Very sweat." },
      { id: "shib", says: "Round two. Bring snacks." },
    ],
  },
  {
    level: 0,
    image: "/home/rooms/cafe.webp",
    focus: "24%",
    glow: "#ffb56b",
    guests: [
      { id: "pepe", says: "One rare, quiet coffee. Please." },
      { id: "bonk", says: "The sugar jar started it." },
    ],
  },
];

/** Long enough for the doors to meet before the room behind them changes */
const DOORS_MS = 460;
const HOLD_MS = 260;

/** A lift: pick a floor, the doors close, and they open on another room. */
export function Rooms({ floors }: { floors: HomeContent["tour"]["floors"] }) {
  const [picked, setPicked] = useState(0);
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);

  // The doors open the first time the lift comes into view
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        setOpen(true);
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    const pending = timers;
    return () => {
      seen.disconnect();
      pending.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const ride = (i: number) => {
    if (i === picked) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    setPicked(i);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(i);
      setOpen(true);
      return;
    }
    setOpen(false);
    timers.current = [
      window.setTimeout(() => setShown(i), DOORS_MS),
      window.setTimeout(() => setOpen(true), DOORS_MS + HOLD_MS),
    ];
  };

  const room = ROOMS[shown];
  const floor = floors[shown];

  return (
    <section
      id="lift"
      ref={section}
      className="lift"
      data-open={open}
      aria-label="Rooms in the building"
      style={{ "--glow": ROOMS[picked].glow } as CSSProperties}
    >
      <div className="lift__view">
        {ROOMS.map((r, i) => (
          <Image
            key={r.level}
            className="lift__picture"
            data-on={i === shown}
            src={r.image}
            alt=""
            fill
            sizes="(max-width: 900px) 180vw, 100vw"
            style={{ objectPosition: `${r.focus} 50%` }}
          />
        ))}
      </div>

      <div className="lift__inside" inert={!open}>
        <div className="lift__text" aria-live="polite">
          <p className="lift__name">{floor.name}</p>
          <h2>{floor.title}</h2>
          <p>{floor.body}</p>
          <Link href={`/building/walk/${room.level}`} className="btn btn--solid lift__go">
            Walk around
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <div className="lift__guests" key={shown}>
          {room.guests.map((g) => (
            <Housemate key={g.id} {...g} />
          ))}
        </div>
      </div>

      <div className="lift__doors" aria-hidden>
        <span />
        <span />
        <strong>{floors[picked].name}</strong>
      </div>

      <div className="lift__panel" role="group" aria-label="Pick a floor">
        {ROOMS.map((r, i) => (
          <button
            key={r.level}
            type="button"
            aria-pressed={i === picked}
            style={{ "--glow": r.glow } as CSSProperties}
            onClick={() => ride(i)}
          >
            <i aria-hidden />
            {floors[i].name}
          </button>
        ))}
      </div>
    </section>
  );
}

function Housemate({ id, says }: Guest) {
  const { findCharacter, openCharacter } = useWorld();
  const { market } = useLiveMarket();
  const who = findCharacter(id);
  if (!who) return null;
  const change = (market[id] ?? MOCK_MARKET[id])?.change24h;

  return (
    <button
      type="button"
      className="lift__guest"
      aria-label={`${who.name} says: ${says} Open profile`}
      onClick={() => openCharacter(id)}
    >
      <span className="lift__bubble">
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
      <CastFigureImage character={who} />
    </button>
  );
}
