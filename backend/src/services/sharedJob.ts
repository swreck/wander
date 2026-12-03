/**
 * One slow piece of work, shared by everyone who asks for it while it runs, and able to answer "still at it" instead
 * of holding a phone's request for the whole time.
 *
 * Why (Ken, Dec 2 2026, "About this place" on a hotel nobody had opened): "it failed. I think it said something like
 * try again, but then the content was there". Production's record: his phone let go of the request after 46 seconds
 * (a phone drops its connections when the screen locks, another app comes forward or the network changes); the server
 * finished writing 20 seconds later. The work was fine and the screen had given up on it. So a phone no longer waits on
 * one long request: it asks, is told "writing" within `soonMs`, and asks again; every ask joins the one piece of work.
 *
 * A failure is remembered for a minute, so a screen that asks again by itself gets the same answer and does not start
 * (and pay for) the work a second time. `fresh` (a person's own "Try again") starts it again.
 */
export type Failed = { error: string };
export type Writing = { writing: true };

export function sharedJobs<T extends object>(fallback: string, failedForMs = 60_000) {
  const running = new Map<string, Promise<T | Failed>>();
  const failed = new Map<string, { at: number; error: string }>();
  return {
    isRunning: (key: string) => running.has(key),
    /** No `soonMs`: the answer, however long it takes (phones still on an older Wander). With it: the answer if it
     *  comes within that time, else `{ writing: true }` while the work carries on. */
    ask(key: string, start: () => Promise<T | Failed>, opts: { soonMs?: number; fresh?: boolean } = {}): Promise<T | Failed | Writing> {
      let job = running.get(key);
      if (!job) {
        const f = failed.get(key);
        if (opts.soonMs && !opts.fresh && f && Date.now() - f.at < failedForMs) return Promise.resolve({ error: f.error });
        job = Promise.resolve()
          .then(start)
          .catch((e: any): Failed => { console.warn("[shared-job]", key, e?.message || e); return { error: fallback }; })
          .then((r) => {
            if ("error" in r) failed.set(key, { at: Date.now(), error: (r as Failed).error }); else failed.delete(key);
            running.delete(key);
            return r;
          });
        running.set(key, job);
      }
      if (!opts.soonMs) return job;
      const work = job;
      return new Promise((answer) => {
        const t = setTimeout(() => answer({ writing: true }), opts.soonMs);
        work.then((r) => { clearTimeout(t); answer(r); });
      });
    },
  };
}
