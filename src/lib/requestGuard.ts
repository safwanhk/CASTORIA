import "server-only";

/**
 * Who is calling. Vercel writes x-forwarded-for itself and drops whatever the
 * visitor sent; anywhere else the header could be made up, so it isn't used.
 * IPv6 visitors own a whole /64, so that is what counts as one caller.
 */
export function clientIp(headers: Headers): string {
  if (!process.env.VERCEL) return "local";
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return ip.includes(":") ? `${ip.split(":").slice(0, 4).join(":")}::/64` : ip;
}

/** True only for requests made by a page of this site. Stops CSRF. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const site = headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;
  try {
    return new URL(origin).host === headers.get("host");
  } catch {
    return false;
  }
}

/** Reads a small JSON body, or null when it is too big, not JSON or the wrong type. */
export async function readSmallJson(request: Request, maxBytes: number): Promise<unknown> {
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) return null;
  if (!request.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > maxBytes) return null;
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}
