/**
 * Deterministic personality engine.
 * Maps market snapshots → fictional entertainment states.
 * NEVER trading advice. NEVER matchmaking input.
 */
import type { CharacterId, MarketSnap, Mood } from "@/lib/types";

export type BehaviorLabel =
  | "Confident"
  | "Excited"
  | "Dramatic"
  | "Disappointed"
  | "Angry"
  | "Unpredictable"
  | "Chaotic"
  | "Quiet"
  | "Disconnected"
  | "Energetic"
  | "Attention-seeking"
  | "Calm"
  | "Comfortable";

/** On-screen feeling driven by the coin chart */
export type ChartFeeling =
  | "ecstatic"
  | "hyped"
  | "chill"
  | "nervous"
  | "salty"
  | "angry";

export interface FeelingMeta {
  feeling: ChartFeeling;
  emoji: string;
  label: string;
  color: string;
  tone: string;
}

export interface PersonalityReading {
  mood: Mood;
  feeling: ChartFeeling;
  emoji: string;
  feelingLabel: string;
  feelingColor: string;
  behavior: BehaviorLabel;
  intensity: number; // 0–100
  drivers: string[];
  blurb: string;
  /** Short in-character line for chat / bubbles */
  line: string;
  /** ISO timestamp of the snapshot used */
  asOf: string;
  /** "none" while there is no price to read */
  source: "none" | "live";
  stale: boolean;
}

const VOLUME_HIGH = 250_000_000;
const VOL_HIGH = 0.65;
const STABLE_VOL = 0.4;
const STABLE_CHANGE = 1.5;

export function moodFromMarket(snap: MarketSnap): Mood {
  const change24h = snap.change24h ?? 0;
  if (change24h >= 8) return "euphoric";
  if (change24h >= 2) return "pumped";
  if (change24h <= -8) return "rekt";
  if (change24h <= -3) return "copium";
  if (snap.volatility >= VOL_HIGH) return "volatile";
  return "chill";
}

/** Coin down → angry / salty. Coin up → hyped / ecstatic. */
export function feelingFromMarket(snap: MarketSnap): ChartFeeling {
  const change24h = snap.change24h ?? 0;
  if (change24h <= -8) return "angry";
  if (change24h <= -3) return "angry";
  if (change24h < -0.5) return "salty";
  if (change24h >= 8) return "ecstatic";
  if (change24h >= 2) return "hyped";
  if (snap.volatility >= VOL_HIGH) return "nervous";
  return "chill";
}

export const FEELING_META: Record<ChartFeeling, FeelingMeta> = {
  ecstatic: {
    feeling: "ecstatic",
    emoji: "🤩",
    label: "ecstatic",
    color: "#6ed9a0",
    tone: "celebrating greens",
  },
  hyped: {
    feeling: "hyped",
    emoji: "😎",
    label: "hyped",
    color: "#7ec8e3",
    tone: "riding the uptick",
  },
  chill: {
    feeling: "chill",
    emoji: "😌",
    label: "chill",
    color: "#c9c0b4",
    tone: "flat tape, soft vibes",
  },
  nervous: {
    feeling: "nervous",
    emoji: "😬",
    label: "nervous",
    color: "#f0b45a",
    tone: "volatility spike",
  },
  salty: {
    feeling: "salty",
    emoji: "😒",
    label: "salty",
    color: "#e8a07a",
    tone: "mild red day",
  },
  angry: {
    feeling: "angry",
    emoji: "😡",
    label: "angry",
    color: "#ff5c39",
    tone: "coin chart in the red",
  },
};

export const MOOD_LABEL: Record<Mood, string> = {
  euphoric: "euphoric",
  pumped: "pumped",
  chill: "chill",
  volatile: "volatile",
  rekt: "rekt",
  copium: "copium",
};

export function readPersonality(
  snap: MarketSnap | undefined,
  opts?: {
    asOf?: string;
    maxAgeMs?: number;
    /** Pass Date.now() from the client when checking freshness */
    now?: number;
    characterId?: CharacterId;
    characterName?: string;
  },
): PersonalityReading {
  const asOf = opts?.asOf ?? "1970-01-01T00:00:00.000Z";
  const source = snap ? "live" : "none";
  const maxAgeMs = opts?.maxAgeMs ?? 1000 * 60 * 60 * 6;
  const asOfMs = new Date(asOf).getTime();
  const stale =
    opts?.now == null
      ? source !== "none"
      : !Number.isFinite(asOfMs) || opts.now - asOfMs > maxAgeMs;

  if (!snap) {
    const meta = FEELING_META.chill;
    return {
      mood: "chill",
      feeling: "chill",
      emoji: meta.emoji,
      feelingLabel: meta.label,
      feelingColor: meta.color,
      behavior: "Disconnected",
      intensity: 20,
      drivers: ["No market snapshot available"],
      blurb: "Signal lost, character is improvising off-camera.",
      line: pickFrom(NO_PRICE_LINES, opts?.characterId ?? ""),
      asOf,
      source,
      stale: true,
    };
  }

  const drivers: string[] = [];
  const change24h = snap.change24h ?? 0;
  const mood = moodFromMarket(snap);
  const feeling = feelingFromMarket(snap);
  const meta = FEELING_META[feeling];
  let behavior: BehaviorLabel = "Calm";
  let intensity = 40;

  if (change24h >= 8) {
    behavior = "Excited";
    intensity = 88;
    drivers.push(`Strong upward move (${fmtPct(change24h)})`);
  } else if (change24h >= 2) {
    behavior = "Confident";
    intensity = 70;
    drivers.push(`Upward drift (${fmtPct(change24h)})`);
  } else if (change24h <= -8) {
    behavior = "Angry";
    intensity = 92;
    drivers.push(`Sharp drop (${fmtPct(change24h)})`);
  } else if (change24h <= -3) {
    behavior = "Angry";
    intensity = 78;
    drivers.push(`Down day (${fmtPct(change24h)})`);
  } else if (change24h < -0.5) {
    behavior = "Disappointed";
    intensity = 58;
    drivers.push(`Soft red (${fmtPct(change24h)})`);
  }

  if (snap.volatility >= VOL_HIGH && feeling !== "angry") {
    behavior = change24h < 0 ? "Unpredictable" : "Chaotic";
    intensity = Math.max(intensity, 78);
    drivers.push(`High volatility (${snap.volatility.toFixed(2)})`);
  }

  if (snap.volume24h >= VOLUME_HIGH * 1.5 && feeling !== "angry") {
    behavior = "Attention-seeking";
    intensity = Math.max(intensity, 82);
    drivers.push("Sudden volume surge");
  } else if (snap.volume24h >= VOLUME_HIGH && feeling !== "angry") {
    if (behavior === "Calm") behavior = "Energetic";
    intensity = Math.max(intensity, 62);
    drivers.push("Elevated volume");
  } else if (snap.volume24h < VOLUME_HIGH * 0.25 && feeling === "chill") {
    behavior = "Quiet";
    intensity = Math.min(intensity, 35);
    drivers.push("Low activity");
  }

  if (
    Math.abs(change24h) < STABLE_CHANGE &&
    snap.volatility < STABLE_VOL &&
    snap.volume24h < VOLUME_HIGH
  ) {
    behavior = "Comfortable";
    intensity = 45;
    drivers.push("Extended stability");
  }

  if (drivers.length === 0) drivers.push("Flat day");

  const name = opts?.characterName ?? snap.symbol;
  const id = opts?.characterId ?? snap.symbol.toLowerCase();
  const blurb = personalityBlurb(behavior, snap.symbol, feeling);
  const line = pickMoodLine(id, name, feeling, change24h);

  return {
    mood,
    feeling,
    emoji: meta.emoji,
    feelingLabel: meta.label,
    feelingColor: meta.color,
    behavior,
    intensity,
    drivers,
    blurb,
    line,
    asOf,
    source,
    stale,
  };
}

function personalityBlurb(
  behavior: BehaviorLabel,
  symbol: string,
  feeling: ChartFeeling,
): string {
  if (feeling === "angry") {
    return `${symbol} chart is bleeding, ${symbol} is furious in the villa.`;
  }
  switch (behavior) {
    case "Excited":
      return `${symbol} is spinning victory laps in the hallway.`;
    case "Confident":
      return `${symbol} walked in like the episode already cut to them.`;
    case "Dramatic":
      return `${symbol} slammed a confessional door and left it ajar.`;
    case "Disappointed":
      return `${symbol} is narrating the day in minor key.`;
    case "Angry":
      return `${symbol} is red-candle raging through the lounge.`;
    case "Unpredictable":
      return `${symbol} keeps changing the channel mid-sentence.`;
    case "Chaotic":
      return `${symbol} turned the Villa into a live remix.`;
    case "Quiet":
      return `${symbol} is watching from the back of the lobby.`;
    case "Disconnected":
      return `${symbol} missed call time, lore pending.`;
    case "Energetic":
      return `${symbol} is collecting audiences like stickers.`;
    case "Attention-seeking":
      return `${symbol} just pulled the fire alarm of vibes.`;
    case "Calm":
      return `${symbol} is holding steady eye contact with destiny.`;
    case "Comfortable":
      return `${symbol} poured tea and refused the plot twist.`;
  }
}

/** In-character confessional / bubble lines from chart feeling */
export function pickMoodLine(
  characterId: string,
  name: string,
  feeling: ChartFeeling,
  change24h = 0,
): string {
  const pct = `${change24h >= 0 ? "+" : ""}${change24h.toFixed(1)}%`;
  const pool = MOOD_LINES[feeling];
  const personal = PERSONAL_MOOD_LINES[characterId]?.[feeling] ?? [];
  const lines = [...personal, ...pool];
  const h = hashId(`${characterId}:${feeling}:${Math.round(change24h * 10)}`);
  return lines[h % lines.length]
    .replaceAll("{name}", name)
    .replaceAll("{pct}", pct);
}

/** Said while a coin has no price: still loading, or the feed is down */
const NO_PRICE_LINES = [
  "Chart's still loading. I refuse to have a mood before it does.",
  "No tape. No mood. Just vibes pending.",
  "Waiting on my candle. Nobody talk to me yet.",
  "Can't see my price. Assuming I'm iconic.",
  "The chart is late. Main character behavior.",
];

function pickFrom(lines: string[], id: string) {
  return lines[hashId(id) % lines.length];
}

const MOOD_LINES: Record<ChartFeeling, string[]> = {
  ecstatic: [
    "GREEN CANDLE ENERGY. Do not talk to me unless you're celebrating.",
    "{pct} and I am legally required to flex.",
    "The chart said yes. I said louder.",
  ],
  hyped: [
    "Feeling myself. Chart agrees. Next.",
    "{pct} today, soft launch my confidence.",
    "Uptick mood: snacks, swagger, zero apologies.",
  ],
  chill: [
    "Flat tape, flat vibes. I'm just vibing in the hallway.",
    "No plot twist yet. Pour the tea.",
    "Stable candle. Stable me. Weirdly peaceful.",
  ],
  nervous: [
    "Volatility is doing cardio in my chest.",
    "Chart's shaking. I'm shaking. We match.",
    "Someone hold the aux before I spiral.",
  ],
  salty: [
    "Mild red and somehow personal.",
    "{pct}. Don't @ me with optimism.",
    "I'm not mad. I'm documenting the disrespect.",
  ],
  angry: [
    "I am NOT okay. The chart is bullying me. 😡",
    "{pct}?! Who authorized this red candle chaos?!",
    "Angry mode unlocked. Soft feelings cancelled.",
    "If one more person says 'it's healthy' I will flip a table.",
    "Confessional voice: I am furious and photogenic about it.",
  ],
};

const PERSONAL_MOOD_LINES: Partial<
  Record<string, Partial<Record<ChartFeeling, string[]>>>
> = {
  pepe: {
    angry: [
      "This red candle is mid. I am mid-furious. Rare rage only. 😡",
      "{pct} on PEPE and you want me to smile? Absolutely not.",
      "Wick Café better have strong foam, my chart is a war crime.",
    ],
    hyped: ["Rare greens. Rare smirk. Do not ruin it."],
    salty: ["Soft red. Soft rage. Still not talking soft."],
  },
  doge: {
    angry: [
      "Such red. Very angry. Wow. 😡",
      "{pct} is not fetch. I refuse this timeline.",
    ],
    ecstatic: ["Such moon. Very wow. I am a golden retriever of gains."],
  },
  wojak: {
    angry: [
      "The library cannot contain this {pct} grief-rage. 😡",
      "I wrote a poem about the dump. It was all caps.",
    ],
    salty: ["Quietly furious in the stacks. Caption later."],
  },
  bonk: {
    angry: [
      "I will bonk the chart. Respectfully. Violently. 😡",
      "{pct}?! Bonk first, cope later.",
    ],
    ecstatic: ["BONK the ceiling. Chart said chaos yes."],
  },
  mog: {
    angry: [
      "Aura only. Angry aura. Do not smile at me. 😡",
      "{pct} and still cooler than your cope, somehow furious.",
    ],
  },
  shib: {
    angry: [
      "Pack mood: protective and pissed. {pct} hurts. 😡",
      "Army energy but the candle is a rival.",
    ],
  },
  ansem: {
    angry: [
      "Who painted my chart red? RED? You know I'm a bull. 😡",
      "{pct}. I'm not mad. I'm lowering my horns. 😡",
    ],
    ecstatic: ["{pct}! STAMPEDE! Everybody move the furniture!"],
  },
  trump: {
    angry: [
      "{pct}? Very unfair candle. Worst candle I've seen today. 😡",
      "I asked for green. I was very clear about the green. 😡",
    ],
    ecstatic: ["{pct}. Tremendous. They said it couldn't be done. It's green."],
  },
  wif: {
    angry: [
      "Pulled the hat over my eyes. Wake me when {pct} is over. 😡",
    ],
    hyped: ["Hat's on. Chart's up. Good day."],
  },
  chillguy: {
    angry: [
      "{pct}. Okay. I did raise one eyebrow. 😡",
    ],
    ecstatic: ["{pct}? Oh, nice."],
  },
  whale: {
    angry: [
      "{pct}. That wasn't me. Why does everyone look at me? 😡",
    ],
    ecstatic: ["{pct}. I barely moved. The water did the rest."],
  },
  popcat: {
    angry: ["Pop. That meant NO. Chart ruined the bit. 😡"],
    hyped: ["Pop pop, greens. Keep up."],
  },
};

export function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function fmtPct(n: number) {
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
}
