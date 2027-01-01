"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Versus } from "@/components/clash/Versus";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import { FLOORS_ELEVATION } from "@/data/floors";
import { getFloorSpace } from "@/data/floorSpaces";

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

export default function BuildingLobbyPage() {
  const { episodes, world, findCharacter, openEpisode } = useWorld();
  const count = FLOORS_ELEVATION.length;
  const clash = episodes[0];
  const a = clash && findCharacter(clash.a);
  const b = clash && findCharacter(clash.b);
  const story = world.news[0];

  return (
    <div>
      <header className="tower-head">
        <Image
          src="/home/tower-on.webp"
          alt="The Castoria tower at night, every floor lit from inside"
          width={1840}
          height={1150}
          sizes="(max-width: 760px) 130vw, 1100px"
          preload
        />
        <div className="tower-head__copy">
          <h1>
            {COUNT_WORDS[count] ?? count} floors,
            <br />
            one tower
          </h1>
          <p>Pick a floor, then walk around inside it.</p>
          <div className="flex flex-wrap gap-2.5">
            <a href="#tower" className="btn btn--solid">
              Pick a floor
            </a>
            <Link href="/villa" className="btn btn--ghost">
              Enter the villa
            </Link>
          </div>
        </div>
      </header>

      {/* The tower itself, roof first: one lit storey per floor */}
      <ol id="tower" className="storeys">
        {FLOORS_ELEVATION.map((f) => {
          const residents = (getFloorSpace(f.id)?.residents ?? [])
            .map(findCharacter)
            .filter((c) => c != null)
            .slice(0, 4);
          return (
            <li key={f.id}>
              <Link href={`/building/walk/${f.id}`} className="storey">
                <span className="storey__index">{f.index}</span>
                <span className="storey__copy">
                  <span className="storey__name">{f.name}</span>
                  <span className="storey__blurb">{f.blurb}</span>
                  <span className="storey__go">
                    Walk in <ArrowRight size={18} aria-hidden />
                  </span>
                </span>
                <span className="storey__room" aria-hidden>
                  {residents.map((c) => (
                    <CastFigureImage key={c.id} character={c} />
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <section className="page-shell pt-16">
        <div className="page-max grid gap-5 md:grid-cols-2">
          <h2 className="page-h2 !mb-1 md:col-span-2">Tonight in the tower</h2>
          {clash && a && b ? (
            <button
              type="button"
              onClick={() => openEpisode(clash.id)}
              className="tile flex flex-col overflow-hidden text-left transition-colors hover:bg-[var(--panel2)]"
            >
              <Versus a={a} b={b} />
              <span className="grid gap-2 p-7">
                <span className="font-display text-[1.45rem] font-bold">{clash.title}</span>
                <span className="text-[15px] text-[var(--dim)]">
                  {clash.narrative ?? clash.rivalry}
                </span>
              </span>
            </button>
          ) : null}
          {story ? (
            <Link
              href="/news"
              className="tile grid content-end gap-3 p-7 transition-colors hover:bg-[var(--panel2)]"
            >
              <span className="text-[14px] text-[var(--lamp)]">{story.at}</span>
              <span className="font-display text-[clamp(1.6rem,2.8vw,2.3rem)] leading-[1.15] font-bold text-balance">
                {story.headline}
              </span>
              <span className="text-[15px] text-[var(--dim)]">{story.blurb}</span>
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
