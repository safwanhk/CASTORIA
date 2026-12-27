"use client";

import type { ReactNode } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import type { VillaZone } from "@/lib/types";

const ZONES: { id: VillaZone; label: string }[] = [
  { id: "villa", label: "The Villa" },
  { id: "afterglow", label: "Afterglow" },
  { id: "open-floor", label: "Open Floor" },
];

/** Night sky, big title, and up to three housemates peeking over the edge. */
export function PageHeader({
  title,
  blurb,
  cast = [],
  showRooms = false,
  children,
}: {
  title: string;
  blurb: string;
  cast?: string[];
  showRooms?: boolean;
  children?: ReactNode;
}) {
  const { zone, setZone, findCharacter } = useWorld();
  const figures = cast.map(findCharacter).filter((c) => c != null);

  return (
    <header className="page-head">
      <div className="page-head__in">
        <div className="page-head__copy">
          <h1>{title}</h1>
          <p>{blurb}</p>
          {showRooms ? (
            <div className="seg" role="tablist" aria-label="Zone">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  role="tab"
                  aria-selected={zone === z.id}
                  onClick={() => setZone(z.id)}
                >
                  {z.label}
                </button>
              ))}
            </div>
          ) : null}
          {children}
        </div>
        {figures.length ? (
          <div className="page-head__cast" aria-hidden>
            {figures.map((c) => (
              <CastFigureImage key={c.id} character={c} />
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );
}
