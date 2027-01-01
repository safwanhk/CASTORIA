import "server-only";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import {
  accountKey,
  isSigned,
  matchTotp,
  MIN_SECRET,
  NO_ACCOUNT_HASH,
  parseAccounts,
  peekToken,
  ROLE_PERMISSIONS,
  signToken,
  verifyPassword,
  type AdminAccount,
  type AdminRole,
  type Permission,
} from "@/lib/adminCrypto";
import { clientIp, isSameOrigin } from "@/lib/requestGuard";
import { logSecurity } from "@/lib/securityLog";

const secure = process.env.NODE_ENV === "production";
/** __Host- makes browsers refuse the cookie from subdomains and over http */
const COOKIE = secure ? "__Host-castoria-admin" : "castoria-admin";

/** Signed out after this long without doing anything */
const IDLE_MS = 30 * 60_000;
/** And after this long in any case */
const MAX_MS = 8 * 60 * 60_000;

export interface AdminUser {
  name: string;
  role: AdminRole;
  canPublish: boolean;
}

interface Session {
  user: string;
  id: string;
  startedAt: number;
  seenAt: number;
}

/** Null = not set up, and then nobody gets in. There is no default account. */
function config(): { accounts: AdminAccount[]; secret: string } | null {
  const accounts = parseAccounts(process.env.ADMIN_USERS);
  const secret = process.env.ADMIN_SESSION_SECRET;
  return accounts && secret && secret.length >= MIN_SECRET ? { accounts, secret } : null;
}

export const isAdminConfigured = () => config() !== null;

const keep = <V>(map: Map<string, V>, isOld: (value: V) => boolean) => {
  for (const [key, value] of map) if (isOld(value)) map.delete(key);
};

/** Sessions ended with "Lock admin", until they would have run out anyway */
const ended = new Map<string, number>();
/** Authenticator codes already used: each one signs in once */
const usedCodes = new Map<string, number>();

export async function checkLogin(
  name: string,
  password: string,
  code: string,
): Promise<{ account: AdminAccount | null; known: string | undefined }> {
  const account = config()?.accounts.find((a) => a.name === name);
  const passwordOk = await verifyPassword(password, account?.password ?? NO_ACCOUNT_HASH);
  const step = account ? matchTotp(account.totp, code) : null;
  if (!account || !passwordOk || step === null) return { account: null, known: account?.name };

  const use = `${account.name}:${step}`;
  keep(usedCodes, (at) => Date.now() - at > 5 * 60_000);
  if (usedCodes.has(use)) return { account: null, known: account.name };
  usedCodes.set(use, Date.now());
  return { account, known: account.name };
}

async function writeCookie(session: Session, account: AdminAccount, secret: string) {
  (await cookies()).set({
    name: COOKIE,
    value: signToken(session, accountKey(account, secret)),
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: IDLE_MS / 1000,
  });
}

async function readSession() {
  // Who is signed in is never worked out ahead of a visit
  await connection();
  const token = (await cookies()).get(COOKIE)?.value;
  const setup = config();
  if (!token || token.length > 1_000 || !setup) return null;
  // The name only picks whose key to check with: the signature decides
  const claim = peekToken(token);
  const account = setup.accounts.find((a) => a.name === claim?.user);
  if (!claim || !account || !isSigned(token, accountKey(account, setup.secret))) return null;

  const session = claim as unknown as Session;
  const now = Date.now();
  // Written so that a missing or odd time fails as well
  const fresh = now - session.seenAt <= IDLE_MS && now - session.startedAt <= MAX_MS;
  if (!fresh || typeof session.id !== "string" || ended.has(session.id)) return null;
  return { session, account, secret: setup.secret };
}

export async function startSession(account: AdminAccount) {
  const now = Date.now();
  await writeCookie(
    { user: account.name, id: randomUUID(), startedAt: now, seenAt: now },
    account,
    config()!.secret,
  );
}

/** Keeps an active admin signed in. False when the session is over. */
export async function renewSession(): Promise<boolean> {
  const current = await readSession();
  if (!current) return false;
  await writeCookie({ ...current.session, seenAt: Date.now() }, current.account, current.secret);
  return true;
}

export async function endSession(): Promise<string | undefined> {
  const current = await readSession();
  keep(ended, (at) => Date.now() - at > MAX_MS);
  if (current) ended.set(current.session.id, Date.now());
  (await cookies()).set({
    name: COOKIE,
    value: "",
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return current?.account.name;
}

/** The role is read from the account list every time, never from the cookie. */
export async function currentAdmin(): Promise<AdminUser | null> {
  const account = (await readSession())?.account;
  if (!account) return null;
  const { name, role } = account;
  return { name, role, canPublish: ROLE_PERMISSIONS[role].includes("content.publish") };
}

/**
 * The gate in front of every admin action. "signed-out" and "forbidden" both
 * mean: do nothing and return nothing.
 */
export async function authorize(
  permission: Permission,
): Promise<{ ok: true; user: AdminUser; ip: string } | { ok: false; reason: "signed-out" | "forbidden" }> {
  const head = await headers();
  const ip = clientIp(head);
  const user = await currentAdmin();
  if (!user) {
    logSecurity("session.rejected", { ip, note: permission });
    return { ok: false, reason: "signed-out" };
  }
  if (!isSameOrigin(head) || !ROLE_PERMISSIONS[user.role].includes(permission)) {
    logSecurity("access.denied", { ip, user: user.name, note: permission });
    return { ok: false, reason: "forbidden" };
  }
  return { ok: true, user, ip };
}
