/**
 * The building blocks of the admin sign-in: password hashes, authenticator
 * codes (TOTP, RFC 6238), signed tokens and the account list.
 * No Next.js in here, so scripts/admin-setup.mjs and the tests use it too.
 */
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

export type AdminRole = "admin" | "viewer";
export type Permission = "content.read" | "content.publish";

/** What each role may do. Anything not listed here is refused. */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  admin: ["content.read", "content.publish"],
  viewer: ["content.read"],
};

export interface AdminAccount {
  name: string;
  role: AdminRole;
  /** From hashPassword(), never the password itself */
  password: string;
  /** Authenticator key, base32 */
  totp: string;
}

export const NAME_RULE = /^[a-z0-9][a-z0-9._-]{1,31}$/;
export const MIN_PASSWORD = 12;
export const MIN_SECRET = 32;

const digest = (value: string) => createHash("sha256").update(value).digest();
/** Takes the same time wherever the two differ, whatever their lengths */
export const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const hmac = (key: string, value: string) =>
  createHmac("sha256", key).update(value).digest("base64url");

// ---- passwords

const LOG_N = 15;
const KEY_BYTES = 32;

function derive(password: string, salt: Buffer, logN: number): Promise<Buffer> {
  const options: ScryptOptions = { N: 2 ** logN, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_BYTES, options, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

const HASH = /^scrypt\.(1[4-7])\.([\w-]{22})\.([\w-]{43})$/;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, LOG_N);
  return `scrypt.${LOG_N}.${salt.toString("base64url")}.${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, logN, salt, key] = stored.match(HASH) ?? [];
  if (!key) return false;
  const actual = await derive(password, Buffer.from(salt, "base64url"), Number(logN));
  return timingSafeEqual(actual, Buffer.from(key, "base64url"));
}

/** Matches no password. Checked for unknown names, so they take as long as real ones. */
export const NO_ACCOUNT_HASH = `scrypt.${LOG_N}.${"A".repeat(22)}.${"A".repeat(43)}`;

// ---- authenticator codes

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SEC = 30;

export function newTotpSecret(): string {
  return Array.from(randomBytes(32), (b) => BASE32[b % 32]).join("");
}

function fromBase32(text: string): Buffer {
  let bits = "";
  for (const c of text) bits += BASE32.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function totpCode(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const at = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The 30-second step a code belongs to, or null. Allows one step of clock drift. */
export function matchTotp(secret: string, code: string, now = Date.now()): number | null {
  const current = Math.floor(now / 1000 / STEP_SEC);
  let match: number | null = null;
  for (const step of [current - 1, current, current + 1]) {
    if (safeEqual(totpCode(secret, step), code)) match = step;
  }
  return match;
}

export function totpUri(name: string, secret: string): string {
  return `otpauth://totp/CASTORIA:${encodeURIComponent(name)}?secret=${secret}&issuer=CASTORIA`;
}

// ---- signed tokens

/**
 * Each account signs with its own key, made from the server secret and that
 * account's password and authenticator. Changing any of them, or removing the
 * account, ends every session it had.
 */
export function accountKey(account: AdminAccount, secret: string): string {
  return hmac(secret, ["session", account.name, account.password, account.totp].join("\n"));
}

export function signToken(payload: object, key: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(key, body)}`;
}

/** The payload as written by someone, NOT checked yet. Only for picking the key. */
export function peekToken(token: string): Record<string, unknown> | null {
  try {
    const data: unknown = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString());
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function isSigned(token: string, key: string): boolean {
  const [body, signature, ...rest] = token.split(".");
  return Boolean(body && signature && !rest.length) && safeEqual(hmac(key, body), signature);
}

// ---- the account list (ADMIN_USERS)

export const packAccounts = (accounts: AdminAccount[]) =>
  Buffer.from(JSON.stringify(accounts)).toString("base64url");

/** Null when the list is missing, damaged or holds anything incomplete. */
export function parseAccounts(packed: string | undefined): AdminAccount[] | null {
  if (!packed) return null;
  let list: unknown;
  try {
    list = JSON.parse(Buffer.from(packed, "base64url").toString());
  } catch {
    return null;
  }
  if (!Array.isArray(list) || !list.length) return null;
  const ok = list.every(
    (a) =>
      typeof a?.name === "string" &&
      NAME_RULE.test(a.name) &&
      typeof a.role === "string" &&
      Object.hasOwn(ROLE_PERMISSIONS, a.role) &&
      typeof a.password === "string" &&
      HASH.test(a.password) &&
      typeof a.totp === "string" &&
      /^[A-Z2-7]{32,}$/.test(a.totp),
  );
  return ok && new Set(list.map((a) => a.name)).size === list.length ? list : null;
}
