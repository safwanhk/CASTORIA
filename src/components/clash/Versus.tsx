import { CastFigureImage } from "@/components/home/CastFigureImage";
import type { Character } from "@/lib/types";

/** Two housemates share a picture, split down the middle in their colours. */
export function Versus({ a, b, big = false }: { a: Character; b: Character; big?: boolean }) {
  return (
    <span className={`versus${big ? " versus--big" : ""}`} aria-hidden>
      {[a, b].map((c, i) => (
        <span
          key={c.id}
          className={`versus__side versus__side--${i ? "b" : "a"}`}
          style={{ ["--color" as string]: c.color }}
        >
          {big ? <span className="versus__name">{c.name}</span> : null}
          <CastFigureImage character={c} />
        </span>
      ))}
    </span>
  );
}
