"use server";

import { updateTag } from "next/cache";
import { authorize } from "@/lib/adminSession";
import {
  listVersions,
  liveVersion,
  readLiveHome,
  readVersion,
  writeContent,
  type ContentKind,
} from "@/lib/contentStore";
import { homeContentSchema, readHomeContent, type HomeContent } from "@/lib/homeContent";
import { logSecurity } from "@/lib/securityLog";
import { parseWorldState } from "@/lib/worldSchema";

export type PublishResult =
  | { ok: true; version: string }
  | { ok: false; reason: "signed-out" | "forbidden" | "invalid" | "conflict" | "read-only"; message: string };

const REFUSED = {
  "signed-out": "Your admin session ended. Sign in again to publish.",
  forbidden: "Your account can look, but not publish.",
} as const;

/** Every publish goes through here, so none can skip the permission check. */
async function publish(
  kind: ContentKind,
  check: () => { data: unknown } | { message: string },
  baseVersion: string,
): Promise<PublishResult> {
  const access = await authorize("content.publish");
  if (!access.ok) {
    return { ok: false, reason: access.reason, message: REFUSED[access.reason] };
  }
  const checked = check();
  if ("message" in checked) return { ok: false, reason: "invalid", message: checked.message };

  if ((await liveVersion(kind)) !== baseVersion) {
    return {
      ok: false,
      reason: "conflict",
      message: "Someone published a newer version while you were editing. Reload to see it.",
    };
  }
  try {
    const version = await writeContent(kind, checked.data);
    updateTag(`content-${kind}`);
    logSecurity("content.published", { ip: access.ip, user: access.user.name, note: `${kind} ${version}` });
    return { ok: true, version };
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM" || code === "ENOENT") {
      return {
        ok: false,
        reason: "read-only",
        message:
          "This server can't save files. Publish from your own computer, then deploy the content folder.",
      };
    }
    throw e;
  }
}

export async function loadHome() {
  if (!(await authorize("content.read")).ok) return null;
  const [live, history] = await Promise.all([readLiveHome(), listVersions("home")]);
  return { ...live, history };
}

export async function loadHomeVersion(version: string): Promise<HomeContent | null> {
  if (!(await authorize("content.read")).ok) return null;
  return readHomeContent(await readVersion("home", String(version)));
}

export async function publishHome(data: unknown, baseVersion: string): Promise<PublishResult> {
  return publish(
    "home",
    () => {
      const parsed = homeContentSchema.safeParse(data);
      if (parsed.success) return { data: parsed.data };
      const issue = parsed.error.issues[0];
      return { message: `${issue.path.join(" › ")}: ${issue.message}` };
    },
    baseVersion,
  );
}

export async function worldVersion() {
  return (await authorize("content.read")).ok ? liveVersion("world") : "";
}

export async function publishWorld(data: unknown, baseVersion: string): Promise<PublishResult> {
  return publish(
    "world",
    () => {
      const parsed = parseWorldState(data);
      return parsed ? { data: parsed } : { message: "Something is missing. Check for empty fields." };
    },
    baseVersion,
  );
}
