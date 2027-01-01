/**
 * Adds an admin, or changes their password and authenticator:  npm run admin:setup
 * Removes one:  npm run admin:setup -- --remove NAME
 *
 * Writes ADMIN_USERS and ADMIN_SESSION_SECRET to .env.local and, if you say
 * yes, to Vercel. The password itself is never stored or sent anywhere.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { createInterface } from "node:readline";
import {
  hashPassword,
  matchTotp,
  MIN_PASSWORD,
  NAME_RULE,
  newTotpSecret,
  packAccounts,
  parseAccounts,
  totpUri,
} from "../src/lib/adminCrypto.ts";

const ENV_FILE = ".env.local";

let hidden = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const echo = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => echo(hidden ? text.replace(/[^\r\n]/g, "") : text);
rl.on("close", () => process.exit(1));

const ask = (question) => new Promise((done) => rl.question(question, (a) => done(a.trim())));
async function askHidden(question) {
  process.stdout.write(question);
  hidden = true;
  const answer = await new Promise((done) => rl.question("", done));
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

function readEnv() {
  return existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
}
function valueOf(env, key) {
  return env.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "");
}
function save(accounts) {
  const env = readEnv();
  const secret = valueOf(env, "ADMIN_SESSION_SECRET");
  const kept = env
    .split(/\r?\n/)
    .filter((line) => !/^(ADMIN_USERS|ADMIN_SESSION_SECRET|ADMIN_PIN)=/.test(line))
    .join("\n")
    .trimEnd();
  writeFileSync(
    ENV_FILE,
    `${kept}${kept ? "\n\n" : ""}ADMIN_USERS=${packAccounts(accounts)}\n` +
      `ADMIN_SESSION_SECRET=${secret?.length >= 32 ? secret : randomBytes(32).toString("base64url")}\n`,
    { mode: 0o600 },
  );
}

function showQr(uri) {
  try {
    // npm carries a QR printer, so nothing has to be installed for this
    const npm = path.join(path.dirname(process.execPath), "node_modules", "npm", "package.json");
    createRequire(npm)("qrcode-terminal").generate(uri, { small: true });
  } catch {
    console.log("(No QR code here. Type the key into the app instead.)");
  }
}

function toVercel(name, value) {
  // The value goes in through stdin, so it never shows in the process list
  const result = spawnSync(`vercel env add ${name} production --sensitive --force`, {
    input: value,
    shell: true,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    console.log(`\nVercel refused ${name}:\n${result.stderr || result.stdout}`);
    return false;
  }
  return true;
}

const saved = valueOf(readEnv(), "ADMIN_USERS");
const accounts = parseAccounts(saved) ?? [];
if (saved && !accounts.length) {
  console.log(`ADMIN_USERS in ${ENV_FILE} can't be read. Delete that line first if you want to start over.`);
  process.exit(1);
}

const removeAt = process.argv.indexOf("--remove");
if (removeAt > -1) {
  const name = process.argv[removeAt + 1];
  const left = accounts.filter((a) => a.name !== name);
  if (left.length === accounts.length) {
    console.log(`There is no admin called "${name}".`);
    process.exit(1);
  }
  if (!left.some((a) => a.role === "admin")) {
    console.log("That is the last admin who can publish, so it stays.");
    process.exit(1);
  }
  accounts.splice(0, accounts.length, ...left);
  console.log(`Removed ${name}.`);
} else {
  console.log("\nCASTORIA admin setup\nYou need an authenticator app on your phone (Google Authenticator, Authy, …).\n");

  let name;
  for (;;) {
    name = (await ask("Name (small letters, no spaces): ")).toLowerCase();
    if (NAME_RULE.test(name)) break;
    console.log("  2 to 32 letters or numbers.");
  }

  let role = "admin";
  if (accounts.some((a) => a.name !== name && a.role === "admin")) {
    role = /^v/i.test(await ask("Can this person publish, or only look? (publish/view): ")) ? "viewer" : "admin";
  }

  let password;
  for (;;) {
    password = await askHidden(`New password (at least ${MIN_PASSWORD} characters, you won't see it while typing): `);
    if (password.length < MIN_PASSWORD) console.log("  Too short.");
    else if (password.toLowerCase().includes(name)) console.log("  Don't put your name in it.");
    else if (new Set(password).size < 6) console.log("  Too simple.");
    else if (password !== (await askHidden("The same password again: "))) console.log("  They were different.");
    else break;
  }

  const totp = newTotpSecret();
  console.log("\nScan this with the authenticator app:\n");
  showQr(totpUri(name, totp));
  console.log(`\nOr type this key: ${totp.match(/.{4}/g).join(" ")}\n`);
  while (matchTotp(totp, (await ask("The 6-digit code the app shows: ")).replace(/\s/g, "")) === null) {
    console.log("  That code is not right. Check that your phone's clock is on automatic.");
  }

  const account = { name, role, password: await hashPassword(password), totp };
  const at = accounts.findIndex((a) => a.name === name);
  if (at > -1) accounts[at] = account;
  else accounts.push(account);
}

save(accounts);
console.log(`\nSaved in ${ENV_FILE}. Restart "npm run dev" to use it on this computer.`);

if (/^y/i.test(await ask("\nUse the same admins on the live site (Vercel)? (y/n): "))) {
  // The live site gets its own signing secret, so a local session is worth nothing there
  const ok =
    toVercel("ADMIN_USERS", packAccounts(accounts)) &&
    toVercel("ADMIN_SESSION_SECRET", randomBytes(32).toString("base64url"));
  console.log(ok ? "\nDone. It works after the next deploy." : "\nThe live site was not changed completely. Run this again.");
}
process.exit(0);
