export type CastArt = { src: string; width: number; height: number };

const figure = (id: string, width: number): CastArt => ({
  src: `/home/cast3d/${id}.webp`,
  width,
  height: 640,
});

/**
 * Full-body cutouts with their real pixel sizes. The ones from `figure` are
 * rendered from blender/castoria-cast.blend and share one floor and scale.
 */
export const CAST_ART: Record<string, CastArt> = {
  ansem: figure("ansem", 389),
  bonk: figure("bonk", 519),
  chillguy: figure("chillguy", 389),
  doge: figure("doge", 389),
  mog: figure("mog", 389),
  pepe: figure("pepe", 389),
  pistacio: figure("pistacio", 386),
  popcat: figure("popcat", 291),
  shib: figure("shib", 389),
  trump: figure("trump", 380),
  whale: figure("whale", 389),
  wif: figure("wif", 389),
  wojak: figure("wojak", 389),
};
