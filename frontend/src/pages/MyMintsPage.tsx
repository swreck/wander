/**
 * My WanderMints (Ken, Dec 5 2026, his words: "I also want a place for people to get back to all of their WanderMints.
 * One way you should add is in the settings. add in an appropriate place a button that says My WanderMints").
 * Every mint of theirs from their first day through today, newest first: the day, then the words with "More?" inline at
 * their end, and nothing else. Never a later day's. Reached from Settings (components/EggSettings).
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { eggToday, type EggCardData } from "../lib/eggs";

const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

// (stopped: the page says so, where it named the next day. Batch 156)
const OFF_WORDS = "WanderMints are off. To get one each day again, turn on “A WanderMint each day” in Settings.";

// (Ken, Dec 5 2026: "keep only the more button next to each. Even inline, e.g. Dec 9 / Xxxx xx xxxxx. More? (link)")
function Mint({ m, today }: { m: EggCardData; today: string }) {
  return (
    <li className="rounded-2xl bg-[#e6e8fd] border border-[#c9cdf5] px-4 py-3">
      <span className="block text-xs text-[#4a4f86]">{m.day === today ? "Today" : date(m.day)}</span>
      <p className="text-[15px] leading-[1.4] text-[#262a52] mt-0.5">
        {m.text}
        {/^https:\/\//.test(m.more || "") && <> <a href={m.more} target="_blank" rel="noopener noreferrer"
          className="font-medium text-[#3d4278] underline underline-offset-2 py-2">More?</a></>}
      </p>
    </li>
  );
}

export default function MyMintsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<{ mints: EggCardData[]; next: string | null; off: boolean } | null>(null);
  const [err, setErr] = useState(false);
  const today = eggToday();
  useEffect(() => {
    let tripId: string | null = null; try { tripId = localStorage.getItem("wander:last-trip-id"); } catch { /* none */ }
    if (!tripId) { setErr(true); return; }
    api.get<{ mints: EggCardData[]; next: string | null; off?: boolean }>(`/eggs/trip/${tripId}/mine?today=${today}`)
      .then((r) => setData({ mints: Array.isArray(r.mints) ? r.mints : [], next: r.next ?? null, off: r.off === true })).catch(() => setErr(true));
  }, [today]);
  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-36">
      <button onClick={() => navigate(-1)} className="min-h-[44px] text-[#6b5d4a]">‹ Back</button>
      <h1 className="text-2xl font-light text-[#3a3128] mt-1">My WanderMints</h1>
      {err && <p className="mt-6 text-[#6b5d4a]">This needs a signal. Try again in a moment.</p>}
      {!err && !data && <p className="mt-6 text-[#6b5d4a]">Loading…</p>}
      {data && !data.mints.length && (
        <p className="mt-4 text-[#6b5d4a]" data-mints-off={data.off || undefined}>{data.off ? OFF_WORDS : data.next ? `Your first WanderMint comes on ${date(data.next)}.` : "There are no WanderMints on this trip."}</p>
      )}
      {data && data.mints.length > 0 && (
        <>
          <ul className="mt-4 space-y-3">
            {data.mints.map((m) => <Mint key={m.day} m={m} today={today} />)}
          </ul>
          {data.off
            ? <p className="mt-4 text-sm text-[#6b5d4a]" data-mints-off>{OFF_WORDS}</p>
            : data.next && <p className="mt-4 text-sm text-[#6b5d4a]">The next one comes on {date(data.next)}.</p>}
        </>
      )}
    </div>
  );
}
