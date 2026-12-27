"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

/** Four doors side by side. One is open, the rest wait as narrow slices. */
const ROOMS = [
  { level: 3, image: "/home/rooms/sky.webp", focus: 0.47, people: ["mog", "popcat"] },
  { level: 2, image: "/home/rooms/villa.webp", focus: 0.62, people: ["chillguy", "wif"] },
  { level: 1, image: "/home/rooms/gym.webp", focus: 0.66, people: ["pepe", "doge"] },
  { level: 0, image: "/home/rooms/cafe.webp", focus: 0.22, people: ["bonk", "shib"] },
];

export function Rooms({ floors }: { floors: HomeContent["tour"]["floors"] }) {
  const [open, setOpen] = useState(0);
  const wait = useRef<number | undefined>(undefined);

  return (
    <section id="lift" className="rooms" aria-label="Rooms in the building">
      <ul className="rooms__row">
        {ROOMS.map((room, i) => {
          const floor = floors[i];
          const isOpen = i === open;
          return (
            <li
              key={room.level}
              className="rooms__room"
              data-open={isOpen}
              style={{ "--focus": room.focus } as CSSProperties}
              // A short wait, so doors don't fly open as the mouse passes by
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                window.clearTimeout(wait.current);
                wait.current = window.setTimeout(() => setOpen(i), 130);
              }}
              onPointerLeave={() => window.clearTimeout(wait.current)}
            >
              <div className="rooms__picture">
                <Image src={room.image} alt="" fill sizes="(max-width: 900px) 200vw, 1200px" />
              </div>
              <button
                type="button"
                className="rooms__door"
                aria-expanded={isOpen}
                aria-controls={`room-${room.level}`}
                onClick={() => setOpen(i)}
              >
                <span>{floor.name}</span>
              </button>
              <div id={`room-${room.level}`} className="rooms__inside" inert={!isOpen}>
                <div className="rooms__people">
                  {room.people.map((id) => (
                    <Housemate key={id} id={id} />
                  ))}
                </div>
                <div className="rooms__text">
                  <div>
                    <p className="rooms__name">{floor.name}</p>
                    <h2>{floor.title}</h2>
                    <p>{floor.body}</p>
                  </div>
                  <Link href={`/building/walk/${room.level}`} className="rooms__go">
                    <span>Walk around</span>
                    <ArrowRight size={18} aria-hidden />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Housemate({ id }: { id: string }) {
  const { findCharacter, openCharacter } = useWorld();
  const { market } = useLiveMarket();
  const who = findCharacter(id);
  if (!who) return null;
  const change = (market[id] ?? MOCK_MARKET[id])?.change24h;

  return (
    <button
      type="button"
      className="rooms__who"
      aria-label={`Open ${who.name}'s profile`}
      onClick={() => openCharacter(id)}
    >
      <span className="rooms__tag">
        {who.name}
        {change === undefined ? null : (
          <b data-up={change >= 0}>
            {change >= 0 ? "+" : ""}
            {change.toFixed(1)}%
          </b>
        )}
      </span>
      <CastFigureImage character={who} />
    </button>
  );
}
