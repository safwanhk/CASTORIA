"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, type PointerEvent } from "react";

const STIFFNESS = 210;
const DAMPING = 13;
/** Seconds the shockwave needs to reach the next letter */
const WAVE_STEP = 0.045;

type Spring = { p: number; v: number; target: number; lean: number; kickAt: number; kick: number };

/**
 * The name behaves like a row of candles: letters pump and light up around the
 * pointer, then bounce back. A press sends a shockwave through all of them.
 */
export function HeroName({ title }: { title: string }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const springs = useRef<Spring[]>([]);
  const raf = useRef(0);
  const letters = Array.from(title);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const spans = () => Array.from(h1.current?.children ?? []) as HTMLElement[];

  const run = () => {
    if (raf.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      let busy = false;
      spans().forEach((el, i) => {
        const s = springs.current[i];
        if (!s) return;
        if (s.kickAt && now >= s.kickAt) {
          s.v += s.kick;
          s.kickAt = 0;
        }
        if (reduce) {
          s.p = s.target;
          s.v = 0;
        } else {
          s.v += ((s.target - s.p) * STIFFNESS - s.v * DAMPING) * dt;
          s.p += s.v * dt;
        }
        if (s.kickAt || Math.abs(s.v) > 0.01 || Math.abs(s.target - s.p) > 0.002) busy = true;
        else s.p = s.target;
        el.style.setProperty("--p", s.p.toFixed(3));
        el.style.setProperty("--lean", (s.lean * s.p).toFixed(3));
      });
      raf.current = busy ? requestAnimationFrame(step) : 0;
    };
    raf.current = requestAnimationFrame(step);
  };

  /** Distance from the pointer to each letter, in letter widths */
  const measure = (clientX: number) => {
    const box = h1.current!.getBoundingClientRect();
    const els = spans();
    const unit = box.width / Math.max(1, els.length);
    if (springs.current.length !== els.length) {
      springs.current = els.map(() => ({ p: 0, v: 0, target: 0, lean: 0, kickAt: 0, kick: 0 }));
    }
    return els.map((el) => (clientX - box.left - el.offsetLeft - el.offsetWidth / 2) / unit);
  };

  const wave = (clientX: number, power: number) => {
    if (reduce) return;
    const now = performance.now();
    measure(clientX).forEach((d, i) => {
      const s = springs.current[i];
      s.kickAt = now + Math.abs(d) * WAVE_STEP * 1000 + 1;
      s.kick = power * Math.exp(-Math.abs(d) * 0.06);
    });
    run();
  };

  const follow = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    measure(e.clientX).forEach((d, i) => {
      const s = springs.current[i];
      s.target = Math.exp(-((d / 0.95) ** 2));
      s.lean = Math.max(-1, Math.min(1, d));
    });
    run();
  };

  const release = () => {
    for (const s of springs.current) s.target = 0;
    run();
  };

  return (
    <h1
      ref={h1}
      aria-label={title}
      onPointerEnter={(e) => e.pointerType === "mouse" && wave(e.clientX, 8)}
      onPointerMove={follow}
      onPointerLeave={release}
      onPointerDown={(e) => wave(e.clientX, 28)}
    >
      {letters.map((c, i) => (
        <span key={i} className="hero__letter" data-c={c} aria-hidden>
          <span className="hero__face">{c}</span>
        </span>
      ))}
    </h1>
  );
}
