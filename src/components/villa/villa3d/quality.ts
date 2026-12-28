import type * as THREE from "three";

/** 0 phones and weak chips · 1 laptops · 2 real graphics cards */
export type Quality = 0 | 1 | 2;

/** A level asked for in the address (?q=0, 1 or 2), for testing. */
export function pinnedQuality(): Quality | null {
  const asked = new URLSearchParams(window.location.search).get("q");
  return asked === "0" || asked === "1" || asked === "2"
    ? (Number(asked) as Quality)
    : null;
}

/** First guess from the hardware; the frame-rate monitor lowers it if needed. */
export function guessQuality(gl: THREE.WebGLRenderer): Quality {
  const pinned = pinnedQuality();
  if (pinned !== null) return pinned;
  if (window.innerWidth < 900 || navigator.maxTouchPoints > 2) return 0;
  const ctx = gl.getContext();
  const info = ctx.getExtension("WEBGL_debug_renderer_info");
  const name = String(
    ctx.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : ctx.RENDERER),
  );
  if (/swiftshader|llvmpipe|basic render/i.test(name)) return 0;
  if (/nvidia|geforce|rtx|radeon (rx|pro)|apple m|arc/i.test(name)) return 2;
  return 1;
}
