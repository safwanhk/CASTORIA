"use client";

import { useMemo, useSyncExternalStore } from "react";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

const VOTES_KEY = "candle-crush.poll-votes.v1";
const VOTES_EVENT = "candle-crush-poll-votes";

function readVotesRaw(): string {
  try {
    return localStorage.getItem(VOTES_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function subscribeVotes(onStoreChange: () => void) {
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(VOTES_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(VOTES_EVENT, handler);
  };
}

function writeVotes(next: Record<string, string>) {
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(next));
  } catch {
    // storage full / private mode
  }
  window.dispatchEvent(new Event(VOTES_EVENT));
}

export default function CommunityPage() {
  const { world, patch } = useWorld();
  const votesRaw = useSyncExternalStore(subscribeVotes, readVotesRaw, () => "{}");
  const votes = useMemo(() => {
    try {
      return JSON.parse(votesRaw) as Record<string, string>;
    } catch {
      return {};
    }
  }, [votesRaw]);

  const totals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of world.polls) {
      map[p.id] = p.options.reduce((s, o) => s + o.votes, 0);
    }
    return map;
  }, [world.polls]);

  const castVote = (pollId: string, optionId: string) => {
    if (votes[pollId]) return;
    writeVotes({ ...votes, [pollId]: optionId });
    patch({
      polls: world.polls.map((poll) =>
        poll.id !== pollId
          ? poll
          : {
              ...poll,
              options: poll.options.map((opt) =>
                opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt,
              ),
            },
      ),
    });
  };

  return (
    <div className="page-shell">
      <PageHeader
        title={world.site.navCommunity}
        blurb="Vote on the house drama, then come and watch it happen."
        cast={["bonk", "popcat", "mog"]}
      />

      <div className="page-max grid gap-14 lg:grid-cols-[1.25fr_1fr]">
        <section>
          <h2 className="page-h2">Cast your vote</h2>
          {world.polls.length === 0 ? (
            <EmptyState title="No polls open" body="Check back after soft launch." />
          ) : (
            <div className="grid gap-4">
              {world.polls.map((p) => (
                <div
                  key={p.id}
                  className="tile p-6 sm:p-7"
                >
                  <h3 className="font-display m-0 text-[1.35rem] leading-[1.2] font-bold text-balance">{p.question}</h3>
                  <div className="mt-2 text-[14px] text-[var(--faint)]">
                    Closes {p.closesAt}
                  </div>
                  <div className="mt-4 grid gap-2">
                    {p.options.map((o) => {
                      const pct = Math.round(
                        (o.votes / Math.max(1, totals[p.id])) * 100,
                      );
                      const mine = votes[p.id] === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          disabled={Boolean(votes[p.id])}
                          onClick={() => castVote(p.id, o.id)}
                          className={`relative min-h-[52px] overflow-hidden rounded-[18px] border px-5 text-left transition-colors ${
                            mine
                              ? "border-[var(--lamp)] bg-[var(--elevated)]"
                              : "border-transparent bg-[var(--elevated)] enabled:hover:border-[var(--line2)]"
                          }`}
                        >
                          <span
                            className={`absolute inset-y-0 left-0 transition-[width] duration-500 ${mine ? "bg-[var(--lamp)]/35" : "bg-[var(--accent)]/25"}`}
                            style={{ width: `${pct}%` }}
                          />
                          <span className="relative flex justify-between gap-3 text-[15px] font-semibold">
                            <span>{o.label}</span>
                            <span className="text-[var(--dim)]">
                              {pct}%
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="page-h2">Coming up</h2>
          {world.events.length === 0 ? (
            <EmptyState title="No events scheduled" />
          ) : (
            <div className="grid">
              {world.events.map((e) => (
                <article
                  key={e.id}
                  className="border-t border-[var(--line2)] py-6"
                >
                  <p className="m-0 text-[15px] font-semibold text-[var(--lamp)]">{e.when}</p>
                  <h3 className="font-display mt-2 mb-0 text-[1.35rem] font-bold">{e.title}</h3>
                  <p className="mt-1 mb-0 text-[14px] text-[var(--faint)]">{e.where}</p>
                  <p className="mt-3 mb-0 text-[15px] text-[var(--dim)]">{e.blurb}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
