import { readPersonality } from "@/lib/personality";
import type { CharacterId, MarketSnap } from "@/lib/types";

export {
  moodFromMarket,
  feelingFromMarket,
  FEELING_META,
  MOOD_LABEL,
  pickMoodLine,
  readPersonality,
  type PersonalityReading,
  type BehaviorLabel,
  type ChartFeeling,
  type FeelingMeta,
} from "@/lib/personality";

/** Latest prices for code outside React. Empty until real ones arrive. */
let current: { market: Partial<Record<CharacterId, MarketSnap>>; asOf?: string } = { market: {} };

/** Browser only: called whenever the live prices are fetched. */
export function setCurrentMarket(market: Partial<Record<CharacterId, MarketSnap>>, asOf: string) {
  current = { market, asOf };
}

/** How a character feels about their chart right now. */
export function currentReading(id: CharacterId, name: string) {
  return readPersonality(current.market[id], {
    asOf: current.asOf,
    characterId: id,
    characterName: name,
  });
}
