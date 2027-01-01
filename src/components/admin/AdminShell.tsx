"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { signOut, stillSignedIn } from "@/lib/adminAuth";
import {
  cloneWorld,
  createSeedWorld,
  getWorld,
  markWorldPublished,
  setWorld,
  subscribeWorld,
  type WorldState,
} from "@/lib/worldState";
import { deriveStatsFromWorld, parseWorldState } from "@/lib/worldSchema";
import { publishWorld, worldVersion } from "@/app/admin/actions";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminPanels, type AdminSection } from "@/components/admin/AdminPanels";
import { BrandMark } from "@/components/admin/BrandMark";
import { HomeEditor } from "@/components/admin/HomeEditor";

const NAV_GROUPS: {
  title: string;
  items: { id: AdminSection; label: string }[];
}[] = [
  {
    title: "Pages",
    items: [{ id: "home", label: "Home page" }],
  },
  {
    title: "World",
    items: [
      { id: "overview", label: "Overview" },
      { id: "site", label: "Site & branding" },
      { id: "enter", label: "Enter page" },
    ],
  },
  {
    title: "Cast",
    items: [
      { id: "characters", label: "Characters" },
      { id: "couples", label: "Couples" },
      { id: "liveDates", label: "Live dates" },
      { id: "episodes", label: "Date episodes" },
    ],
  },
  {
    title: "Broadcast",
    items: [
      { id: "feed", label: "Confessionals" },
      { id: "news", label: "News" },
      { id: "polls", label: "Polls & Events" },
    ],
  },
  {
    title: "House",
    items: [
      { id: "rooms", label: "Rooms" },
      { id: "rules", label: "House Rules" },
      { id: "building", label: "3D / Building" },
    ],
  },
];

const NAV_FLAT = NAV_GROUPS.flatMap((g) => g.items);

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Rendered only for signed-in admins. `canPublish` is for show: the server checks it. */
export function AdminShell({ canPublish, userName }: { canPublish: boolean; userName: string }) {
  const [signedOut, setSignedOut] = useState(false);
  const [section, setSection] = useState<AdminSection>("home");
  const [draft, setDraft] = useState<WorldState>(() => cloneWorld(getWorld()));
  const [savedFlash, setSavedFlash] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const baseVersion = useRef("");
  const [dirty, setDirty] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    let cancelled = false;
    worldVersion().then((version) => {
      if (!cancelled) baseVersion.current = version;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Working in here keeps the session going, walking away ends it
  useEffect(() => {
    let active = false;
    const onActivity = () => {
      active = true;
    };
    const timer = window.setInterval(async () => {
      const wasActive = active;
      active = false;
      if (!(await stillSignedIn(wasActive))) setSignedOut(true);
    }, 60_000);
    window.addEventListener("keydown", onActivity);
    window.addEventListener("pointerdown", onActivity);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("pointerdown", onActivity);
    };
  }, []);

  useEffect(() => {
    return subscribeWorld(() => {
      if (!dirtyRef.current) setDraft(cloneWorld(getWorld()));
    });
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const save = async () => {
    setSaveError("");
    const withStats = {
      ...draft,
      stats: {
        ...draft.stats,
        ...deriveStatsFromWorld(draft),
        dates: draft.stats.dates,
      },
    };
    if (!parseWorldState(withStats)) {
      setSaveError("Draft failed validation, check required fields.");
      return;
    }
    setSaving(true);
    let result: Awaited<ReturnType<typeof publishWorld>>;
    try {
      result = await publishWorld(withStats, baseVersion.current);
    } catch {
      setSaveError("Couldn't reach the server. Nothing was published.");
      return;
    } finally {
      setSaving(false);
    }
    if (!result.ok) {
      setSaveError(result.message);
      if (result.reason === "signed-out") setSignedOut(true);
      return;
    }
    baseVersion.current = result.version;
    markWorldPublished(result.version);
    setWorld(cloneWorld(withStats));
    setDraft(cloneWorld(withStats));
    setDirty(false);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  };

  const discard = () => {
    setDraft(cloneWorld(getWorld()));
    setDirty(false);
  };

  const resetAll = () => {
    if (!confirm("Load the original world into the editor? Visitors see it only after you publish.")) return;
    setDraft(createSeedWorld());
    setDirty(true);
  };

  const updateDraft = (next: WorldState) => {
    setDraft(next);
    setDirty(true);
  };

  const selectSection = (id: AdminSection) => {
    setSection(id);
    setNavOpen(false);
  };

  const counts = useMemo(
    () => ({
      characters: draft.characters.length,
      couples: draft.couples.length,
      live: draft.liveDates.length,
      feed: draft.feed.length,
      news: draft.news.length,
    }),
    [draft],
  );

  const sectionLabel =
    NAV_FLAT.find((n) => n.id === section)?.label ?? "Overview";

  const navBody = (
    <>
      <div className="relative border-b border-line px-4 py-4 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[11px] border border-line bg-panel">
            <BrandMark size={20} />
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
              Control room
            </div>
            <div className="text-[15px] font-semibold tracking-[-0.02em]">
              castoria
            </div>
          </div>
        </div>
      </div>

      <nav className="relative flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-2.5 font-mono text-[10px] tracking-[0.14em] text-faint uppercase">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const on = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`relative w-full rounded-[11px] px-3 py-2.5 text-left text-[13px] font-medium transition-colors sm:py-2 ${
                      on
                        ? "bg-panel2 text-text shadow-[inset_0_0_0_1px_rgba(60,60,250,0.22)]"
                        : "text-dim hover:bg-panel hover:text-text"
                    }`}
                  >
                    {on ? (
                      <span className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                    ) : null}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="relative border-t border-line p-3">
        <Link
          href="/"
          className="mb-1 block rounded-[11px] px-3 py-2.5 text-[12px] text-dim transition-colors hover:bg-panel hover:text-text sm:py-2"
        >
          ← View site
        </Link>
        <button
          type="button"
          onClick={async () => {
            if (await signOut()) window.location.reload();
            else setSaveError("Couldn't reach the server. You are still signed in.");
          }}
          className="w-full rounded-[11px] px-3 py-2.5 text-left text-[12px] text-faint transition-colors hover:bg-panel hover:text-dim sm:py-2"
        >
          Lock admin ({userName})
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-text">
      {signedOut ? (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <AdminLogin onDone={() => setSignedOut(false)} />
        </div>
      ) : null}
      {/* Desktop sidebar */}
      <aside className="relative hidden h-full w-[248px] shrink-0 flex-col border-r border-line bg-[#0c0a09] lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(60,60,250,0.12),transparent_70%)]" />
        {navBody}
      </aside>

      {/* Mobile drawer */}
      {navOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
          />
          <aside className="relative flex h-full w-[min(288px,86vw)] flex-col border-r border-line bg-[#0c0a09] shadow-[20px_0_60px_rgba(0,0,0,0.45)] anim-pop">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(60,60,250,0.12),transparent_70%)]" />
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              className="absolute top-3.5 right-3 z-10 grid h-9 w-9 place-items-center rounded-[10px] border border-line2 bg-panel text-dim"
              aria-label="Close"
            >
              <MenuIcon open />
            </button>
            {navBody}
          </aside>
        </div>
      ) : null}

      <div
        className={`min-w-0 flex-1 flex-col ${section === "home" ? "flex" : "hidden"}`}
      >
        <HomeEditor
          characters={draft.characters}
          onOpenMenu={() => setNavOpen(true)}
          canPublish={canPublish}
          onSignedOut={() => setSignedOut(true)}
        />
      </div>

      <div
        className={`min-w-0 flex-1 flex-col ${section === "home" ? "hidden" : "flex"}`}
      >
        <header className="relative shrink-0 border-b border-line bg-[#0d0b0a]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 px-3 py-3 sm:gap-3 sm:px-5 sm:py-3.5 lg:px-6">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] border border-line2 bg-panel text-text lg:hidden"
              aria-label="Open menu"
            >
              <MenuIcon open={false} />
            </button>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px] font-medium tracking-[-0.025em] sm:text-[18px]">
                {sectionLabel}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] tracking-[0.04em] text-faint sm:text-[11px]">
                <span>{counts.characters} chars</span>
                <span className="text-line2">·</span>
                <span>{counts.live} live</span>
                <span className="hidden text-line2 xs:inline sm:inline">·</span>
                <span className="hidden sm:inline">{counts.feed} feed</span>
                {dirty ? (
                  <>
                    <span className="text-line2">·</span>
                    <span className="inline-flex items-center gap-1.5 text-gold">
                      <i className="h-1.5 w-1.5 rounded-full bg-gold" />
                      unsaved
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-line2">·</span>
                    <span>synced</span>
                  </>
                )}
              </div>
            </div>

            {canPublish ? null : (
              <span className="rounded-full border border-line2 px-3 py-1.5 text-[12px] text-dim">View only</span>
            )}
            {saveError ? (
              <span role="alert" className="max-w-[340px] rounded-[12px] border border-[rgba(60,60,250,0.35)] bg-[rgba(60,60,250,0.1)] px-3 py-1.5 text-[12px] text-[#ffb3b3]">
                {saveError}
              </span>
            ) : null}
            {savedFlash ? (
              <span className="hidden rounded-full border border-[rgba(110,217,160,0.35)] bg-[rgba(110,217,160,0.1)] px-3 py-1.5 font-mono text-[11px] text-good sm:inline-flex">
                Published
              </span>
            ) : null}

            {/* Desktop actions */}
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={discard}
                disabled={!dirty}
                className="rounded-[11px] border border-line2 bg-panel px-3.5 py-2 text-[12px] font-medium text-dim transition-colors hover:border-faint hover:text-text disabled:opacity-30"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="rounded-[11px] border border-[rgba(60,60,250,0.28)] bg-[rgba(60,60,250,0.06)] px-3.5 py-2 text-[12px] font-medium text-accent transition-colors hover:bg-[rgba(60,60,250,0.12)]"
              >
                Load originals
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!canPublish || !dirty || saving}
                className="rounded-[11px] bg-accent px-4 py-2 text-[12px] font-semibold text-[var(--accent-ink)] shadow-[0_8px_24px_rgba(60,60,250,0.25)] transition-colors hover:bg-[#4158FF] disabled:opacity-30 disabled:shadow-none"
              >
                {saving ? "Publishing…" : "Publish"}
              </button>
            </div>

            {/* Compact mobile save */}
            <button
              type="button"
              onClick={save}
              disabled={!canPublish || !dirty || saving}
              className="rounded-[11px] bg-accent px-3.5 py-2 text-[12px] font-semibold text-[var(--accent-ink)] disabled:opacity-30 md:hidden"
            >
              {saving ? "Publishing…" : "Publish"}
            </button>
          </div>

          {/* Mobile secondary actions */}
          <div className="flex gap-2 border-t border-line px-3 py-2 md:hidden">
            <button
              type="button"
              onClick={discard}
              disabled={!dirty}
              className="flex-1 rounded-[10px] border border-line2 bg-panel px-3 py-2 text-[12px] font-medium text-dim disabled:opacity-30"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="flex-1 rounded-[10px] border border-[rgba(60,60,250,0.28)] bg-[rgba(60,60,250,0.06)] px-3 py-2 text-[12px] font-medium text-accent"
            >
              Load originals
            </button>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              background:
                "radial-gradient(ellipse 60% 40% at 10% 0%, rgba(60,60,250,0.07), transparent 50%), radial-gradient(ellipse 50% 35% at 90% 10%, rgba(65,88,255,0.05), transparent 45%)",
            }}
          />
          <div className="candle-grid pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative p-3 pb-8 sm:p-5 lg:p-6">
            <AdminPanels
              section={section}
              draft={draft}
              setDraft={updateDraft}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

