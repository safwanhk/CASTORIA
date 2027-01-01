import { NextResponse, type NextRequest } from "next/server";
import { adminCsp } from "@/lib/csp";

/**
 * Gives every visit to /admin its own one-time script key. This is not the
 * login: src/lib/adminSession.ts checks that on the page and in every action.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("base64");
  const csp = adminCsp(nonce);

  const headers = new Headers(request.headers);
  // Next.js reads the key from here and puts it on its own scripts
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: "/admin/:path*" };
