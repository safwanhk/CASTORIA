/**
 * Counts requests in this server's memory. On Vercel each running copy of the
 * server counts for itself, so this is the inner fence: the outer one is a
 * rate limit rule in the Vercel Firewall.
 */
interface Count {
  used: number;
  resetAt: number;
}

const MAX_KEYS = 10_000;

export function createLimiter(limit: number, windowMs: number) {
  const counts = new Map<string, Count>();

  return {
    /** Counts one try. Returns 0 when allowed, else the seconds to wait. */
    take(key: string, now = Date.now()): number {
      let count = counts.get(key);
      if (!count || count.resetAt <= now) {
        // A Map keeps the oldest first. When full, the older half goes at once:
        // memory can't be filled from outside, and a flood stays cheap
        counts.delete(key);
        if (counts.size >= MAX_KEYS) {
          for (const old of counts.keys()) {
            counts.delete(old);
            if (counts.size <= MAX_KEYS / 2) break;
          }
        }
        count = { used: 0, resetAt: now + windowMs };
        counts.set(key, count);
      }
      if (count.used >= limit) return Math.ceil((count.resetAt - now) / 1000);
      count.used += 1;
      return 0;
    },
    /** The try was fine after all: don't count it */
    giveBack(key: string) {
      const count = counts.get(key);
      if (count?.used) count.used -= 1;
    },
  };
}
