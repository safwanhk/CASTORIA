/**
 * Attacks a real production build on this computer:
 *   npm run build && npm run test:security
 * It starts its own server with throw-away accounts. It never touches the live site.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, request as httpRequest } from "node:http";
import path from "node:path";
import test, { after, before } from "node:test";
import { accountKey, hashPassword, newTotpSecret, packAccounts, signToken, totpCode } from "../../src/lib/adminCrypto.ts";

const PORT = 3187;
const BASE = `http://localhost:${PORT}`;
const SECRET = "test-secret-".repeat(4);
const COOKIE = "__Host-castoria-admin";
const PASSWORD = "a test password 42";
const people = {};
const hookCalls = [];
let server, log = "";

/** fetch() refuses to fake Origin and Host, an attacker's tool does not */
function send(method, url, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(BASE + url, { method, headers }, (res) => {
      const parts = [];
      res.on("data", (d) => parts.push(d)).on("end", () => {
        const text = Buffer.concat(parts).toString();
        let json = null;
        try { json = JSON.parse(text); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on("error", reject);
    req.end(body);
  });
}
const SESSION = "/api/admin/session";
const own = { Origin: BASE, "Content-Type": "application/json" };
const post = (data, headers = own) =>
  send("POST", SESSION, { headers, body: typeof data === "string" ? data : JSON.stringify(data) });
const cookieOf = (res) => res.headers["set-cookie"]?.[0].split(";")[0];
const check = async (cookie) => (await send("GET", SESSION, { headers: { Cookie: cookie } })).json.unlocked;
const step = () => Math.floor(Date.now() / 30_000);
const forge = (person, session, secret = SECRET) =>
  `${COOKIE}=${signToken({ user: person.name, id: crypto.randomUUID(), startedAt: Date.now(), seenAt: Date.now(), ...session }, accountKey(person, secret))}`;

async function start(env) {
  const next = path.resolve("node_modules/next/dist/bin/next");
  server = spawn(process.execPath, [next, "start", "-p", String(PORT)], {
    env: { ...process.env, ADMIN_USERS: "", ADMIN_SESSION_SECRET: "", SECURITY_ALERT_WEBHOOK: "", ...env },
  });
  const ready = new Promise((resolve, reject) => {
    const read = (d) => { log += d; if (/Ready in/.test(log)) resolve(); };
    server.stdout.on("data", read);
    server.stderr.on("data", read);
    server.on("exit", () => reject(new Error(`server stopped:\n${log}`)));
  });
  await ready;
}
const stop = () => new Promise((done) => { server.removeAllListeners("exit"); server.on("exit", done); server.kill(); });

before(async () => {
  for (const [name, role] of [["boss", "admin"], ["guest", "viewer"]]) {
    people[name] = { name, role, password: await hashPassword(PASSWORD), totp: newTotpSecret() };
  }
  await start({ ADMIN_USERS: packAccounts(Object.values(people)), ADMIN_SESSION_SECRET: SECRET });
}, { timeout: 60_000 });
after(() => server?.kill());

/** The ids Next.js gives the admin actions: an attacker reads them from the page's scripts */
function actionIds() {
  const file = ".next/server/server-reference-manifest.json";
  const { node } = JSON.parse(readFileSync(file, "utf8"));
  return Object.fromEntries(Object.entries(node).map(([id, a]) => [a.exportedName, id]).filter(([name]) => !name.startsWith("$$")));
}
const act = (name, args, headers = {}) =>
  send("POST", "/admin", {
    headers: { Origin: BASE, "Content-Type": "text/plain;charset=UTF-8", "Next-Action": actionIds()[name], Accept: "text/x-component", ...headers },
    body: JSON.stringify(args),
  });

// Order matters below: wrong sign-ins are counted, and five are allowed.

test("a correct sign-in works, its cookie is locked down, and its code works once", async () => {
  const body = { name: "boss", password: PASSWORD, code: totpCode(people.boss.totp, step()) };
  const ok = await post(body);
  assert.equal(ok.status, 200);
  const cookie = ok.headers["set-cookie"][0];
  for (const part of [/^__Host-castoria-admin=/, /; HttpOnly/i, /; Secure/i, /; SameSite=strict/i, /; Path=\/(;|$)/i]) assert.match(cookie, part);
  assert.ok(!/domain=/i.test(cookie));
  assert.equal(await check(cookieOf(ok)), true);
  assert.equal((await post(body)).status, 401, "the same code again");
});

test("CSRF: other sites can't sign in, renew or sign out", async () => {
  const cookie = forge(people.boss);
  for (const method of ["POST", "PUT", "DELETE"]) {
    for (const bad of [{}, { Origin: "https://evil.example" }, { Origin: "null" }, { Origin: `http://localhost:${PORT}.evil.example` }, { Origin: BASE, "Sec-Fetch-Site": "cross-site" }]) {
      const res = await send(method, SESSION, { headers: { "Content-Type": "application/json", Cookie: cookie, ...bad }, body: method === "POST" ? "{}" : undefined });
      assert.equal(res.status, 403, `${method} ${JSON.stringify(bad)}`);
    }
  }
  assert.equal(await check(cookie), true);
});

test("signing out kills the session, also for someone who copied the cookie", async () => {
  const cookie = forge(people.boss);
  assert.equal(await check(cookie), true);
  await send("DELETE", SESSION, { headers: { ...own, Cookie: cookie } });
  assert.equal(await check(cookie), false);
  assert.equal((await send("PUT", SESSION, { headers: { ...own, Cookie: cookie } })).status, 401);
});

test("forged, expired and foreign sessions are refused", async () => {
  const min = 60_000, now = Date.now();
  const good = forge(people.boss);
  const [body, sig] = good.slice(COOKIE.length + 1).split(".");
  const asBoss = Buffer.from(JSON.stringify({ user: "boss", id: "x", startedAt: now, seenAt: now })).toString("base64url");
  const bad = {
    "no signature": `${COOKIE}=${body}.`,
    "signature of another payload": `${COOKIE}=${asBoss}.${sig}`,
    "guest's key, boss's name": forge({ ...people.guest, name: "guest" }, { user: "boss" }),
    "wrong server secret": forge(people.boss, {}, "x".repeat(40)),
    "old password": forge({ ...people.boss, password: people.guest.password }),
    "idle for 31 minutes": forge(people.boss, { seenAt: now - 31 * min }),
    "9 hours old": forge(people.boss, { startedAt: now - 9 * 60 * min }),
    "unknown person": forge({ name: "ghost", password: "", totp: "" }),
    "the old PIN cookie": "candle-crush.admin=abc.def",
    "times missing": forge(people.boss, { startedAt: undefined, seenAt: undefined }),
    "no session id": forge(people.boss, { id: undefined }),
    "times as text": forge(people.boss, { startedAt: "x", seenAt: "x" }),
  };
  for (const [what, cookie] of Object.entries(bad)) assert.equal(await check(cookie), false, what);
  assert.equal(await check(good), true);
});

test("every admin action refuses strangers, viewers can't publish, other sites can't act", async () => {
  const names = ["loadHome", "loadHomeVersion", "publishHome", "publishWorld", "worldVersion"];
  assert.deepEqual(Object.keys(actionIds()).sort(), names, "a new action needs a check here");
  const before = existsSync("content") ? readdirSync("content") : null;
  const args = { publishHome: [{}, ""], publishWorld: [{}, ""], loadHomeVersion: ["x"], loadHome: [], worldVersion: [] };
  for (const name of names) {
    const res = await act(name, args[name]);
    assert.match(res.text, /"signed-out"|^1:null|:""|:null/m, name);
    assert.ok(!/CASTORIA|hero|"ok":true/.test(res.text), name);
  }
  const guest = { Cookie: forge(people.guest) };
  for (const name of ["publishHome", "publishWorld"]) assert.match((await act(name, args[name], guest)).text, /"forbidden"/);
  // A viewer who writes "admin" into the session is still a viewer
  assert.match((await act("publishHome", args.publishHome, { Cookie: forge(people.guest, { role: "admin", canPublish: true }) })).text, /"forbidden"/);
  assert.match((await act("loadHome", [], guest)).text, /"hero"/);

  const boss = { Cookie: forge(people.boss) };
  assert.ok(!/"ok":true|"invalid"/.test((await act("publishHome", args.publishHome, { ...boss, Origin: "https://evil.example" })).text));
  const noOrigin = await send("POST", "/admin", { headers: { ...boss, "Content-Type": "text/plain", "Next-Action": actionIds().publishHome }, body: "[{},\"\"]" });
  assert.match(noOrigin.text, /"forbidden"/);
  // Signed in for real: reaches the content check, and bad content stops there
  assert.match((await act("publishHome", args.publishHome, boss)).text, /"invalid"/);
  for (const v of ["../home", "..\\..\\.env", "/etc/passwd", "20260101T000000000Z/../../home"]) {
    assert.ok(!/"hero"|ADMIN/.test((await act("loadHomeVersion", [v], boss)).text), v);
  }
  assert.deepEqual(existsSync("content") ? readdirSync("content") : null, before, "nothing was written");
});

test("the editor is only sent to signed-in people", async () => {
  const stranger = await send("GET", "/admin");
  assert.match(stranger.text, /Unlock admin/);
  assert.ok(!/AdminEditor|canPublish/.test(stranger.text));
  assert.match((await send("GET", "/admin", { headers: { Cookie: forge(people.guest) } })).text, /canPublish/);
  // The well-known way around a check that lives only in the proxy
  const bypass = await send("GET", "/admin", { headers: { "x-middleware-subrequest": "src/proxy:src/proxy:src/proxy:src/proxy:src/proxy" } });
  assert.ok(!/canPublish/.test(bypass.text));
});

test("admin page: a fresh script key per visit, on every script, nothing cached or framed", async () => {
  const [a, b] = await Promise.all([send("GET", "/admin"), send("GET", "/admin")]);
  const key = (r) => r.headers["content-security-policy"].match(/'nonce-([^']+)'/)[1];
  assert.notEqual(key(a), key(b));
  const scripts = a.text.match(/<script\b[^>]*>/g);
  assert.ok(scripts.length > 3);
  for (const s of scripts) assert.ok(s.includes(`nonce="${key(a)}"`), s);
  const csp = a.headers["content-security-policy"];
  assert.ok(!/script-src[^;]*('unsafe-inline'|youtube|'unsafe-eval')/.test(csp));
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(a.headers["x-frame-options"], "DENY");
  assert.match(a.headers["cache-control"], /no-store/);
  assert.match(a.headers["x-robots-tag"], /noindex/);
});

test("every page and file carries the security headers", async () => {
  const js = (await send("GET", "/")).text.match(/\/_next\/static\/[^"]+\.js/)[0];
  for (const url of ["/", "/villa", "/characters", "/no-such-page", "/api/market", "/castoria-logo.png", js]) {
    const { headers: h } = await send("GET", url);
    assert.match(h["strict-transport-security"], /max-age=63072000/, url);
    assert.equal(h["x-content-type-options"], "nosniff", url);
    assert.equal(h["referrer-policy"], "strict-origin-when-cross-origin", url);
    assert.match(h["content-security-policy"], /frame-ancestors/, url);
    assert.notEqual(h["access-control-allow-origin"], "*", url);
    assert.equal(h["x-powered-by"], undefined, url);
  }
  assert.match((await send("GET", "/")).headers["content-security-policy"], /object-src 'none'.*base-uri 'none'/);
});

test("private files, debug addresses and source maps are not served", async () => {
  const js = (await send("GET", "/")).text.match(/\/_next\/static\/[^"]+\.js/)[0];
  for (const url of ["/.env", "/.env.local", "/.git/config", "/package.json", "/content/home.json", "/..%2f.env.local", "/%2e%2e/.env.local", "/_next/../.env.local", "/_next/static/../../.env.local", "/.next/required-server-files.json", "/__nextjs_original-stack-frames", "/_next/webpack-hmr", "/api/admin", `${js}.map`]) {
    const res = await send("GET", url);
    assert.ok(res.status >= 300, `${url} ${res.status}`);
    assert.ok(!/ADMIN_USERS|HF_TOKEN/.test(res.text), url);
  }
});

test("SSRF: the image tool only reads this site's own pictures", async () => {
  for (const target of ["http://169.254.169.254/latest/meta-data", "https://example.com/a.png", "//example.com/a.png", `${BASE}/castoria-logo.png`, "/_next/image?url=/castoria-logo.png&w=64&q=75"]) {
    assert.equal((await send("GET", `/_next/image?url=${encodeURIComponent(target)}&w=64&q=75`)).status, 400, target);
  }
});

test("XSS: what is in the address never comes back as code", async () => {
  const probe = "<script>alert(7)</script>";
  for (const url of [`/?q=${encodeURIComponent(probe)}`, `/characters?c=${encodeURIComponent(probe)}`, `/building/walk/${encodeURIComponent(probe)}`, `/${encodeURIComponent(probe)}`]) {
    assert.ok(!(await send("GET", url)).text.includes(probe), url);
  }
});

test("the browser code holds no secrets", () => {
  const dir = ".next/static";
  const files = readdirSync(dir, { recursive: true }).filter((f) => /\.(js|css|json)$/.test(f));
  assert.ok(files.length > 10);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), "utf8");
    assert.ok(!/ADMIN_(USERS|PIN|SESSION_SECRET)|SECURITY_ALERT_WEBHOOK|HF_TOKEN|hf_[A-Za-z0-9]{20}|otpauth|BEGIN [A-Z ]*PRIVATE KEY|sourceMappingURL=.*\.map/.test(text), f);
  }
});

test("bad input gets a plain refusal; then guessing is blocked, also all at once", async () => {
  // 1 wrong try was used above (the repeated code)
  const big = JSON.stringify({ name: "boss", password: "x".repeat(50_000), code: "000000" });
  const extra = { name: "boss", password: "x", code: "000000", role: "admin" };
  for (const bad of [big, extra]) assert.equal((await post(bad)).status, 400);
  const notJson = await post("name=boss", { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" });
  assert.equal(notJson.status, 400);

  const guess = (password) => post({ name: "boss", password, code: "000000" });
  const tries = await Promise.all(Array.from({ length: 12 }, (_, i) => guess(`guess ${i}`)));
  const count = (s) => tries.filter((r) => r.status === s).length;
  assert.deepEqual([count(401), count(429)], [1, 11]);
  assert.ok(Number(tries.find((r) => r.status === 429).headers["retry-after"]) > 0);

  const right = { name: "boss", password: PASSWORD, code: totpCode(people.boss.totp, step() + 1) };
  assert.equal((await post(right)).status, 429, "blocked also with the right password");
  for (const header of ["X-Forwarded-For", "X-Real-IP", "Forwarded", "X-Vercel-Forwarded-For"]) {
    assert.equal((await post(right, { ...own, [header]: "9.9.9.9" })).status, 429, `${header} must not reset the count`);
  }
});

test("the log tells what happened, without anything secret", () => {
  for (const event of ["login.ok", "login.failed", "login.blocked", "logout", "access.denied"]) assert.match(log, new RegExp(`"security":"${event}"`));
  // The one expected error is Next.js refusing the action sent from evil.example
  const errors = log.match(/^.*Error:.*$/gm)?.filter((e) => !e.includes("Invalid Server Actions request"));
  assert.deepEqual(errors, [], "the server must not hit errors on the way");
  for (const secret of [PASSWORD, SECRET, people.boss.totp, people.boss.password, "guess 1", `${COOKIE}=`]) assert.ok(!log.includes(secret));
});

test("the price API can't be flooded", async () => {
  const all = [];
  for (let i = 0; i < 5; i++) all.push(...(await Promise.all(Array.from({ length: 30 }, () => send("GET", `/api/market?x=${i}`)))));
  assert.ok(all.filter((r) => r.status === 429).length >= 29);
  for (const method of ["POST", "PUT", "DELETE"]) assert.equal((await send(method, "/api/market")).status, 405);
});

test("the answer is the same for a wrong name, password or code, and alerts never go out unencrypted", async () => {
  await stop();
  const hook = createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)).on("end", () => { hookCalls.push(b); res.end(); }); });
  await new Promise((done) => hook.listen(0, done));
  await start({ ADMIN_USERS: packAccounts(Object.values(people)), ADMIN_SESSION_SECRET: SECRET, SECURITY_ALERT_WEBHOOK: `http://localhost:${hook.address().port}` });
  const timed = async (body) => { const t = performance.now(); const r = await post(body); return { text: r.text, status: r.status, ms: performance.now() - t }; };
  await timed({ name: "boss", password: "warm up", code: "000000" });
  const name = await timed({ name: "nobody", password: PASSWORD, code: "000000" });
  const password = await timed({ name: "boss", password: "wrong", code: totpCode(people.boss.totp, step()) });
  const code = await timed({ name: "boss", password: PASSWORD, code: "000000" });
  assert.deepEqual([name.status, name.text], [password.status, password.text]);
  assert.deepEqual([name.status, name.text], [code.status, code.text]);
  assert.ok(name.ms > password.ms / 3, `a made-up name must not answer faster (${name.ms} vs ${password.ms})`);
  // Alerts only go over https, so this plain http address must get nothing
  assert.equal(hookCalls.length, 0);
  hook.close();
});

test("without accounts nobody gets in, and there is no default password", async () => {
  await stop();
  await start({ ADMIN_PIN: "crush" });
  const res = await post({ name: "admin", password: "crush", code: "000000" });
  assert.equal(res.status, 503);
  assert.equal(await check(forge(people.boss)), false);
  await stop();
});
