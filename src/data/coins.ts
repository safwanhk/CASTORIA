import type { CharacterId } from "@/lib/types";

export interface Coin {
  symbol: string;
  /** Solana mint address, the key DEX Screener is asked for */
  address: string;
  /** CoinGecko id, for the 7-day chart DEX Screener does not have */
  geckoId: string;
  /**
   * The coin lives on another chain and this address is its Solana copy. The
   * price is right, but DEX Screener's market cap only counts the copies (a few
   * hundred dollars for Dogecoin), so the cap comes from CoinGecko instead.
   */
  bridged?: boolean;
}

/** Every character's coin. Checked against DEX Screener, Jupiter and CoinGecko. */
export const COINS: Record<CharacterId, Coin> = {
  doge: {
    symbol: "DOGE",
    address: "DoGEV7LASBkQbibMc5k5vKnTZoMg423GpJ5QtJEGfm7R",
    geckoId: "dogecoin",
    bridged: true,
  },
  pepe: {
    symbol: "PEPE",
    address: "PEPEqnuuCDbBC89p1u9vpnP1KQ2oj1xTcQBsjt9X55m",
    geckoId: "pepe",
    bridged: true,
  },
  shib: {
    symbol: "SHIB",
    address: "shib5gSoVKPjwkXrxRk7SbQFzb2R9rQB3TgQWYX4RwW",
    geckoId: "shiba-inu",
    bridged: true,
  },
  bonk: {
    symbol: "BONK",
    address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    geckoId: "bonk",
  },
  // The Solana Wojak. The older Ethereum one has no real trading on Solana.
  wojak: {
    symbol: "WOJAK",
    address: "8J69rbLTzWWgUJziFY8jeu5tDwEPBwUz4pKBMr5rpump",
    geckoId: "wojak-4",
  },
  mog: {
    symbol: "MOG",
    address: "26VfKb7jjtdEdvfovoBijScoZmJbWWasFZkgfUD5w7cy",
    geckoId: "mog-coin",
    bridged: true,
  },
  popcat: {
    symbol: "POPCAT",
    address: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
    geckoId: "popcat",
  },
  ansem: {
    symbol: "ANSEM",
    address: "9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump",
    geckoId: "the-black-bull",
  },
  trump: {
    symbol: "TRUMP",
    address: "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
    geckoId: "official-trump",
  },
  wif: {
    symbol: "WIF",
    address: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
    geckoId: "dogwifcoin",
  },
  chillguy: {
    symbol: "CHILLGUY",
    address: "Df6yfrKC8kZE3KNkrHERKzAetSxbrWeniQfyJY4Jpump",
    geckoId: "chill-guy",
  },
  whale: {
    symbol: "WHITEWHALE",
    address: "a3W4qutoEJA4232T2gwZUfgYJTetr96pU4SJMwppump",
    geckoId: "the-white-whale",
  },
};
