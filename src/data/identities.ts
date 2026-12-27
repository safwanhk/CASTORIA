/**
 * Fictional character identity bible, entertainment only.
 */
export interface CharacterIdentity {
  archetype: string;
  personality: string;
  storyline: string;
  /** Short bio override used on identity surfaces */
  bio: string;
}

export const IDENTITIES: Record<string, CharacterIdentity> = {
  doge: {
    archetype: "The Popular One",
    personality: "Confident, friendly, unpredictable, wow as a lifestyle.",
    storyline:
      "Everybody knows DOGE, but popularity comes with pressure. The Villa watches every soft launch.",
    bio: "The original hallway celebrity. Kindness with zoomies. Fame is a roommate that never sleeps.",
  },
  pepe: {
    archetype: "The Mysterious One",
    personality: "Quiet, unpredictable, difficult to read, rare on purpose.",
    storyline:
      "Nobody knows what PEPE is thinking. Confessional lights dim when he walks in.",
    bio: "Collector of moods. Speaks softly, lands hard. Screenshots are his love language.",
  },
  shib: {
    archetype: "The Attention Seeker",
    personality: "Social, energetic, competitive, always recruiting the room.",
    storyline:
      "Always trying to stay in the spotlight. Pack loyalty is the brand and the burden.",
    bio: "Snacks, plans, and a chorus. If the episode needs volume, SHIB answers first.",
  },
  bonk: {
    archetype: "The Wild Card",
    personality: "Chaotic, spontaneous, energetic, tension becomes a sound effect.",
    storyline:
      "BONK treats every silence like a setup. Helmets recommended, feelings optional.",
    bio: "Cartoon physics with manners. If the vibe dips, the bat comes out.",
  },
  wojak: {
    archetype: "The Feeler",
    personality: "Sincere, sensitive, quietly intense, captions later.",
    storyline:
      "WOJAK carries the emotional B-roll. Hope is not a skill issue, it's a plotline.",
    bio: "Emotionally vintage. Essays arrive without warning. Soft landings preferred.",
  },
  mog: {
    archetype: "The Aura",
    personality: "Cool, selective, magnetic, orbit, don't chase.",
    storyline:
      "MOG enters last and still owns the frame. Small talk is a side quest.",
    bio: "Chronically online, selectively present. The room notices collisions first.",
  },
  popcat: {
    archetype: "The Timing Artist",
    personality: "Rhythmic, playful, suspenseful, communication via pops.",
    storyline:
      "POPCAT turns silence into cliffhangers. Sync or get left in the loop.",
    bio: "Mouth open since forever. Timing is the whole romance.",
  },
  pistacio: {
    archetype: "The Unbothered Shell",
    personality: "Round, green, quiet conviction, vertical candle energy.",
    storyline:
      "PISTACIO showed up with crazy volume and refused to move. Flies orbit, charts print.",
    bio: "Freshly cracked and somehow everywhere. Holds through the silence.",
  },
  ansem: {
    archetype: "The Black Bull",
    personality: "Bold, loud, loyal, always leaning forward.",
    storyline:
      "ANSEM only knows one direction. The gym bets on him, and he bets on everything.",
    bio: "Bronze horns, blue shades, gold chain. Charges first, checks the chart after.",
  },
  trump: {
    archetype: "The Showman",
    personality: "Grand, certain, allergic to understatement.",
    storyline:
      "TRUMP turned the Candle Deck into a stage. Every candle gets a review, and every review is glowing.",
    bio: "A cartoon in a navy suit and a very long tie. Thumbs up, spotlight on.",
  },
  wif: {
    archetype: "The One With the Hat",
    personality: "Sweet, simple, proud, warm-headed.",
    storyline:
      "Everybody wants to know what's under the hat. WIF isn't telling, and the villa can't cope.",
    bio: "A dog. A pink knitted hat. Somehow that's the whole story, and it's enough.",
  },
  chillguy: {
    archetype: "The Unbothered Friend",
    personality: "Calm, kind, slow to react, impossible to rattle.",
    storyline:
      "CHILLGUY sat down on the villa sofa on day one. Every storm in the house ends up beside him.",
    bio: "Hands in pockets, half a smile. The person you sit next to when it's all too much.",
  },
  whale: {
    archetype: "The Big Mover",
    personality: "Gentle, deep, patient, heavier than intended.",
    storyline:
      "WHITE WHALE wants a quiet life, but every small step sends a wave through the building.",
    bio: "Soft voice, big splash. Watches the tide from the observatory.",
  },
};

export function getIdentity(id: string): CharacterIdentity {
  return (
    IDENTITIES[id] ?? {
      archetype: "The Newcomer",
      personality: "Still writing the lore.",
      storyline: "Freshly minted, plot pending.",
      bio: "A new legend entering the building.",
    }
  );
}
