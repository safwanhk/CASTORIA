"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { FLOORS, type FloorId } from "@/data/floors";

function floorActive(pathname: string | null, id: FloorId, href: string) {
  if (!pathname) return false;
  if (pathname === `/building/walk/${id}`) return true;
  if (href === "/") return pathname === "/";
  // Every floor lives under /building, so the lobby only matches exactly
  if (id === "lobby") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

export function FloorRail({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [zooming, setZooming] = useState<FloorId | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const onFloorClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, id: FloorId, href: string) => {
      if (floorActive(pathname, id, href)) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      if (timer.current) window.clearTimeout(timer.current);
      setZooming(id);
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timer.current = window.setTimeout(
        () => {
          router.push(`/building/walk/${id}`);
          setZooming(null);
        },
        reduced ? 60 : 380,
      );
    },
    [pathname, router],
  );

  return (
    <nav
      aria-label="Building floors"
      className={`flex max-w-full gap-1.5 ${compact ? "overflow-x-auto pb-1" : "flex-wrap"}`}
    >
      {FLOORS.map((f) => {
        const on = floorActive(pathname, f.id, f.href);
        const zoomingHere = zooming === f.id;
        return (
          <Link
            key={f.id}
            href={`/building/walk/${f.id}`}
            onClick={(e) => onFloorClick(e, f.id, f.href)}
            className={`building-rail-chip shrink-0 px-1.5 py-1 transition-colors ${
              on
                ? "text-[var(--text)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            } ${zoomingHere ? "building-rail-chip--zoom text-[var(--accent)]" : ""}`}
          >
            <div className="text-[12px] opacity-70">
              {f.index}
              {zoomingHere ? " enter" : ""}
            </div>
            <div
              className={`whitespace-nowrap text-[14px] ${on ? "font-medium" : "font-normal"}`}
            >
              {f.name}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
