/** The sign-in building blocks on their own:  npm run test:security */
import assert from "node:assert/strict";
import test from "node:test";
import {
  accountKey, hashPassword, isSigned, matchTotp, newTotpSecret, packAccounts, parseAccounts,
  signToken, totpCode, verifyPassword, NO_ACCOUNT_HASH,
} from "../../src/lib/adminCrypto.ts";
import { createLimiter } from "../../src/lib/rateLimit.ts";

test("authenticator codes match the RFC 6238 examples", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // "12345678901234567890"
  for (const [seconds, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]]) {
    assert.equal(totpCode(secret, Math.floor(seconds / 30)), code);
  }
});

test("codes work for one step of clock drift, not two", () => {
  const secret = newTotpSecret();
  const now = 1_700_000_000_000;
  const step = Math.floor(now / 30_000);
  for (const d of [-1, 0, 1]) assert.equal(matchTotp(secret, totpCode(secret, step + d), now), step + d);
  for (const d of [-2, 2]) assert.equal(matchTotp(secret, totpCode(secret, step + d), now), null);
  assert.equal(matchTotp(secret, "", now), null);
});

test("passwords are salted, and only the right one fits", async () => {
  const [a, b] = await Promise.all([hashPassword("correct horse 1"), hashPassword("correct horse 1")]);
  assert.notEqual(a, b);
  assert.ok(!a.includes("correct"));
  assert.equal(await verifyPassword("correct horse 1", a), true);
  assert.equal(await verifyPassword("correct horse 2", a), false);
  assert.equal(await verifyPassword("x", NO_ACCOUNT_HASH), false);
  assert.equal(await verifyPassword("x", "x"), false);
});

test("a changed or foreign token is refused, and a new password ends old sessions", () => {
  const me = { name: "me", role: "admin", password: "p1", totp: "t1" };
  const key = accountKey(me, "s".repeat(32));
  const token = signToken({ user: "me" }, key);
  const [body, sig] = token.split(".");
  assert.equal(isSigned(token, key), true);
  const forged = Buffer.from('{"user":"me","seenAt":9e15}').toString("base64url");
  for (const bad of [`${forged}.${sig}`, `${body}.`, body, "", ".", `${token}.x`, `${body}.${sig}A`]) {
    assert.equal(isSigned(bad, key), false, bad);
  }
  for (const other of [
    accountKey({ ...me, password: "p2" }, "s".repeat(32)),
    accountKey({ ...me, totp: "t2" }, "s".repeat(32)),
    accountKey({ ...me, name: "you" }, "s".repeat(32)),
    accountKey(me, "z".repeat(32)),
  ]) assert.equal(isSigned(token, other), false);
});

test("one bad entry makes the whole account list unusable", async () => {
  const good = { name: "me", role: "admin", password: await hashPassword("a long password"), totp: newTotpSecret() };
  assert.deepEqual(parseAccounts(packAccounts([good])), [good]);
  for (const bad of [
    { ...good, role: "owner" }, { ...good, role: "toString" }, { ...good, password: "plain" },
    { ...good, totp: "" }, { ...good, name: "A b" }, null,
  ]) assert.equal(parseAccounts(packAccounts([good, bad])), null);
  assert.equal(parseAccounts(packAccounts([good, good])), null);
  for (const bad of [undefined, "", "%%%", packAccounts([])]) assert.equal(parseAccounts(bad), null);
});

test("the limiter blocks after the limit, then opens again, and its memory is bounded", () => {
  const l = createLimiter(2, 1_000);
  assert.deepEqual([l.take("a", 0), l.take("a", 0), l.take("a", 0), l.take("b", 0)], [0, 0, 1, 0]);
  assert.equal(l.take("a", 1_000), 0);
  l.giveBack("a");
  assert.deepEqual([l.take("a", 1_001), l.take("a", 1_001), l.take("a", 1_001)], [0, 0, 1]);
  const start = performance.now();
  for (let i = 0; i < 200_000; i++) l.take(`x${i}`, 2_000);
  assert.ok(performance.now() - start < 2_000, "a flood of new callers must stay cheap");
});
