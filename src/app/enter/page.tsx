"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CAST_ART } from "@/components/home/castArt";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

type FieldErrors = {
  name?: string;
  ticker?: string;
  pitch?: string;
};

const STEPS = [
  { t: "You write the profile", d: "Original copy only. No stolen lore." },
  { t: "The villa reviews the vibe", d: "Mock queue. Real patience." },
  { t: "Open Floor debut", d: "When it unlocks, your character joins the map." },
  { t: "You only watch", d: "No steering crushes. Snacks allowed." },
];

/** The outline everyone starts from, before they have a face */
const NOBODY = CAST_ART.wojak;

export default function EnterPage() {
  const { world } = useWorld();
  const s = world.site;
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [pitch, setPitch] = useState("");
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = "Give them a name.";
    if (!/^[A-Za-z0-9]{2,8}$/.test(ticker.trim())) next.ticker = "Use 2 to 8 letters or numbers.";
    if (pitch.trim().length < 24) next.pitch = "Tell us a little more, at least a sentence.";
    return next;
  }

  return (
    <div className="page-shell">
      <PageHeader title={s.enterTitle} blurb={s.enterBlurb} />

      <div className="page-max grid gap-16">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1fr] lg:gap-14">
          <div className="nobody" aria-hidden>
            <div className="nobody__figure">
              <Image src={NOBODY.src} alt="" width={NOBODY.width} height={NOBODY.height} unoptimized />
              <span>{ticker.trim().slice(0, 8).toUpperCase() || "?"}</span>
            </div>
            <div className="nobody__name">{name.trim() || "Who are you?"}</div>
          </div>

          {sent ? (
            <div className="grid content-center justify-items-start gap-4" role="status">
              <h2 className="page-h2 !mb-0">{s.enterSuccessTitle}</h2>
              <p className="m-0 max-w-[48ch] text-[16px] text-[var(--dim)]">
                {name} ({ticker.toUpperCase()}) {s.enterSuccessBody}
              </p>
              <Link href="/villa" className="btn btn--solid">
                Back to {s.navVilla}
              </Link>
            </div>
          ) : (
            <form
              className="grid content-center gap-6"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const next = validate();
                setErrors(next);
                if (Object.keys(next).length === 0) setSent(true);
              }}
            >
              <div>
                <p className="m-0 max-w-[52ch] text-[16px]">{s.enterPrompt}</p>
                <p className="mt-2 mb-0 text-[14px] text-[var(--faint)]">{s.enterPromptHint}</p>
              </div>
              <div className="grid gap-6 sm:grid-cols-[1.6fr_1fr]">
                <label className="field content-start">
                  <span>Character name</span>
                  <input
                    value={name}
                    maxLength={24}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "err-name" : undefined}
                    placeholder="Candle Pup"
                  />
                  <FieldError id="err-name" text={errors.name} />
                </label>
                <label className="field content-start">
                  <span>Ticker</span>
                  <input
                    value={ticker}
                    maxLength={8}
                    onChange={(e) => setTicker(e.target.value)}
                    aria-invalid={Boolean(errors.ticker)}
                    aria-describedby={errors.ticker ? "err-ticker" : undefined}
                    placeholder="WAX"
                  />
                  <FieldError id="err-ticker" text={errors.ticker} />
                </label>
              </div>
              <label className="field">
                <span>Their story</span>
                <textarea
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  aria-invalid={Boolean(errors.pitch)}
                  aria-describedby={errors.pitch ? "err-pitch" : undefined}
                  rows={5}
                  placeholder="Who are they when the candles go out?"
                />
                <FieldError id="err-pitch" text={errors.pitch} />
              </label>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="submit" className="btn btn--solid">
                  Pitch them to the house
                </button>
                <small className="text-[14px] text-[var(--faint)]">
                  A demo. Nothing you write is sent anywhere.
                </small>
              </div>
            </form>
          )}
        </div>

        <section>
          <h2 className="page-h2">What happens next</h2>
          <ol className="m-0 grid list-none gap-x-8 gap-y-7 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.t}>
                <b className="font-display text-[1.9rem] text-[var(--lamp)]">{i + 1}</b>
                <h3 className="mt-2 mb-0 text-[17px] font-semibold">{step.t}</h3>
                <p className="mt-1.5 mb-0 text-[15px] text-[var(--dim)]">{step.d}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <span id={id} role="alert" className="text-[14px] text-[var(--danger)]">
      {text}
    </span>
  );
}
