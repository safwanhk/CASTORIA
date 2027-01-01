/**
 * What pages may load and run. Anything not named here is blocked by the
 * visitor's browser, also when it was slipped into the page by an attacker.
 */
const dev = process.env.NODE_ENV === "development";

function policy(rules: Record<string, string>): string {
  const all: Record<string, string> = {
    "default-src": "'self'",
    "style-src": "'self' 'unsafe-inline'",
    "font-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'none'",
    "form-action": "'self'",
    ...rules,
  };
  const parts = Object.entries(all).map(([name, value]) => `${name} ${value}`);
  if (process.env.VERCEL) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

const evalInDev = dev ? " 'unsafe-eval'" : "";

/** The letters on the 3D signs: troika-three-text reads them from here, as data only */
const SIGN_LETTERS =
  "https://cdn.jsdelivr.net/gh/lojjic/unicode-font-resolver@v1.0.1/packages/data/";

/**
 * Public pages are prepared at build time, so their own inline scripts can't
 * carry a one-time key: 'unsafe-inline' stays. These pages show nothing a
 * visitor typed to anyone else and hold no login.
 * wasm + blob: workers unpack the 3D models and draw the signs. YouTube: the music.
 */
export const SITE_CSP = policy({
  "script-src": `'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://www.youtube.com${evalInDev}`,
  "worker-src": "'self' blob:",
  "connect-src": `'self' blob: data: ${SIGN_LETTERS}`,
  "img-src": "'self' data: blob:",
  "frame-src": "https://www.youtube.com https://www.youtube-nocookie.com",
  // The admin editor shows the home page in a frame
  "frame-ancestors": "'self'",
});

/** Admin: only scripts carrying this visit's key run, and nobody may frame it. */
export const adminCsp = (nonce: string) =>
  policy({
    "script-src": `'self' 'nonce-${nonce}' 'strict-dynamic'${evalInDev}`,
    "connect-src": "'self'",
    "img-src": "'self' data: blob:",
    "frame-src": "'self'",
    "frame-ancestors": "'none'",
  });
