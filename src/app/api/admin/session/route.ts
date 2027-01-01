import { z } from "zod";
import {
  checkLogin,
  currentAdmin,
  endSession,
  isAdminConfigured,
  renewSession,
  startSession,
} from "@/lib/adminSession";
import { createLimiter } from "@/lib/rateLimit";
import { clientIp, isSameOrigin, readSmallJson } from "@/lib/requestGuard";
import { logSecurity } from "@/lib/securityLog";

const WINDOW_MS = 15 * 60_000;
const perVisitor = createLimiter(5, WINDOW_MS);
/** Wrong tries from everywhere together: only raises the alarm, so nobody can lock the owner out */
const everyone = createLimiter(20, WINDOW_MS);

const login = z.strictObject({
  name: z.string().trim().toLowerCase().min(1).max(32),
  password: z.string().min(1).max(200),
  code: z.string().regex(/^\d{6}$/),
});

const answer = (body: object, status = 200, headers?: HeadersInit) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const refused = () => answer({ error: "Not allowed" }, 403);

/** Is this browser signed in? */
export async function GET() {
  return answer({ unlocked: (await currentAdmin()) !== null });
}

/** Sign in */
export async function POST(request: Request) {
  if (!isSameOrigin(request.headers)) return refused();
  const ip = clientIp(request.headers);

  // Counted before the check, so tries sent at the same moment count too
  const wait = perVisitor.take(ip);
  if (wait) {
    logSecurity("login.blocked", { ip });
    return answer({ error: "Too many tries. Wait a few minutes." }, 429, {
      "Retry-After": String(wait),
    });
  }
  if (!isAdminConfigured()) {
    return answer({ error: "Admin sign-in is not set up on this server yet." }, 503);
  }

  const body = login.safeParse(await readSmallJson(request, 2_000));
  if (!body.success) return answer({ error: "Fill in all three fields." }, 400);

  const { name, password, code } = body.data;
  const { account, known } = await checkLogin(name, password, code);
  if (!account) {
    logSecurity("login.failed", { ip, user: known });
    if (everyone.take("all")) logSecurity("login.attack", { ip, user: known });
    // The same words whichever part was wrong
    return answer({ error: "Name, password or code is wrong." }, 401);
  }

  perVisitor.giveBack(ip);
  await startSession(account);
  logSecurity("login.ok", { ip, user: account.name });
  return answer({ unlocked: true });
}

/** Still working: keep the session going */
export async function PUT(request: Request) {
  if (!isSameOrigin(request.headers)) return refused();
  return (await renewSession()) ? answer({ unlocked: true }) : answer({ unlocked: false }, 401);
}

/** Lock admin */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request.headers)) return refused();
  const user = await endSession();
  if (user) logSecurity("logout", { ip: clientIp(request.headers), user });
  return answer({ unlocked: false });
}
