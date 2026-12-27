/** Official coin logos (CoinGecko / coin-logos pack), served from /public/logos. */
export const CHARACTER_LOGOS: Record<string, string> = {
  doge: "/logos/doge.png",
  pepe: "/logos/pepe.png",
  shib: "/logos/shib.png",
  bonk: "/logos/bonk.png",
  wojak: "/logos/wojak.png",
  mog: "/logos/mog.png",
  popcat: "/logos/popcat.png",
  pistacio: "/logos/pistacio-face.png",
  ansem: "/logos/ansem.png",
  trump: "/logos/trump.png",
  wif: "/logos/wif.png",
  chillguy: "/logos/chillguy.png",
  whale: "/logos/whale.png",
};

/** Cache-bust so browsers pick up replaced logo files. */
export const LOGO_VERSION = "castoria-portrait-5";

export function characterLogoSrc(id: string): string | undefined {
  const path = CHARACTER_LOGOS[id];
  if (!path) return undefined;
  return `${path}?v=${LOGO_VERSION}`;
}
