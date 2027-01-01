"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/admin/BrandMark";
import { signIn } from "@/lib/adminAuth";

const INPUT =
  "mt-1.5 w-full rounded-[12px] border border-line2 bg-[#100e0c] px-4 py-3 text-[16px] text-text outline-none placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_rgba(60,60,250,0.12)] sm:text-[15px]";
const LABEL = "mt-4 block text-[13px] text-dim";

/**
 * Name, password and the code from the phone.
 * `onDone` is used when the session ran out while editing: nothing reloads, so
 * unsaved work stays.
 */
export function AdminLogin({ onDone }: { onDone?: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const field = (name: string) => String(new FormData(form).get(name) ?? "");
    setBusy(true);
    setError("");
    const problem = await signIn(field("name"), field("password"), field("code").replace(/\s/g, ""));
    if (!problem) {
      if (onDone) onDone();
      else window.location.reload();
      return;
    }
    setBusy(false);
    setError(problem);
    // Codes work once, so the next try needs a fresh one
    (form.elements.namedItem("code") as HTMLInputElement).value = "";
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg px-4 py-8">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 20%, rgba(60,60,250,0.16), transparent 60%), radial-gradient(ellipse 50% 40% at 80% 80%, rgba(65,88,255,0.08), transparent 55%)",
        }}
      />
      <div className="candle-grid pointer-events-none absolute inset-0 opacity-40" />
      <form
        method="post"
        onSubmit={submit}
        className="relative w-full max-w-[400px] overflow-hidden rounded-[18px] border border-line bg-panel/95 p-5 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-7"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-[#100e0c]">
            <BrandMark size={22} />
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">castoria</div>
            <div className="text-[13px] text-dim">Control room</div>
          </div>
        </div>
        <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.04em] text-text sm:mt-6 sm:text-[32px]">
          {onDone ? "Sign in again" : "Unlock admin"}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-dim">
          {onDone
            ? "Your session ended. Your unpublished changes are still here."
            : "Edit the home page and the world, then publish when it looks right."}
        </p>
        <label className={LABEL}>
          Name
          <input
            name="name"
            className={INPUT}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={32}
            required
            autoFocus
          />
        </label>
        <label className={LABEL}>
          Password
          <input
            name="password"
            type="password"
            className={INPUT}
            autoComplete="current-password"
            maxLength={200}
            required
          />
        </label>
        <label className={LABEL}>
          6-digit code from your authenticator app
          <input
            name="code"
            className={INPUT}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\s*\d{3}\s?\d{3}\s*"
            title="6 numbers"
            maxLength={9}
            required
          />
        </label>
        {error ? (
          <p role="alert" className="mt-3 text-[13px] text-[#ffb3b3]">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 h-11 w-full rounded-[12px] bg-accent text-[14px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[#4158FF] disabled:opacity-50"
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
        {onDone ? null : (
          <Link
            href="/"
            prefetch={false}
            className="mt-4 block text-center text-[12px] text-faint transition-colors hover:text-dim"
          >
            ← Back to the site
          </Link>
        )}
      </form>
    </div>
  );
}
