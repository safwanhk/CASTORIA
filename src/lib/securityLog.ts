import "server-only";
import { after } from "next/server";
import { createLimiter } from "@/lib/rateLimit";

type SecurityEvent =
  | "login.ok"
  | "login.failed"
  | "login.blocked"
  | "login.attack"
  | "logout"
  | "session.rejected"
  | "access.denied"
  | "content.published";

/** Events worth a message, with the line the owner reads. */
const ALERTS: Partial<Record<SecurityEvent, string>> = {
  "login.ok": "Someone signed in to the admin panel",
  "login.blocked": "Too many wrong admin sign-ins, blocked for 15 minutes",
  "login.attack": "Many wrong admin sign-ins in a short time",
  "access.denied": "An admin action was refused",
  "content.published": "New content was published",
};

const alertLimit = createLimiter(3, 10 * 60_000);

/**
 * One JSON line per event in the server log, which the app can add to but not
 * change or delete. Never pass passwords, codes, tokens or what was typed as
 * the name: people sometimes type their password there.
 */
export function logSecurity(
  event: SecurityEvent,
  details: { ip: string; user?: string; note?: string },
) {
  const line = JSON.stringify({ security: event, at: new Date().toISOString(), ...details });
  if (event === "login.ok" || event === "logout" || event === "content.published") {
    console.info(line);
  } else {
    console.warn(line);
  }

  const text = ALERTS[event];
  const hook = process.env.SECURITY_ALERT_WEBHOOK;
  if (!text || !hook?.startsWith("https://") || alertLimit.take(event)) return;
  const message = `CASTORIA: ${text} (user: ${details.user ?? "unknown"}, from: ${details.ip})`;
  after(async () => {
    try {
      await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          new URL(hook).host === "hooks.slack.com" ? { text: message } : { content: message },
        ),
        signal: AbortSignal.timeout(5_000),
        redirect: "error",
      });
    } catch {
      console.warn(JSON.stringify({ security: "alert.not-sent", event }));
    }
  });
}
