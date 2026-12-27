import { ClashBadge, ClashBolt } from "@/components/clash/ClashArt";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import type { Character } from "@/lib/types";

/**
 * Two housemates share a picture. A clash gets the comic red and blue corners
 * with "VS!"; allies keep their own colours.
 */
export function Versus({
  a,
  b,
  big = false,
  allies = false,
}: {
  a: Character;
  b: Character;
  big?: boolean;
  allies?: boolean;
}) {
  return (
    <span className={`versus${big ? " versus--big" : ""}${allies ? "" : " versus--clash"}`} aria-hidden>
      {[a, b].map((c, i) => {
        const side = i ? "b" : "a";
        return (
          <span
            key={c.id}
            className={`versus__side versus__side--${side}${allies ? "" : ` clash-corner clash-corner--${side}`}`}
            style={{ ["--color" as string]: c.color }}
          >
            {big ? <span className="clash-name">{c.name}</span> : null}
            <CastFigureImage character={c} />
          </span>
        );
      })}
      {allies ? null : (
        <>
          <ClashBolt />
          <ClashBadge />
        </>
      )}
    </span>
  );
}
