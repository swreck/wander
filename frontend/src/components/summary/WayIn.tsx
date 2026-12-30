/**
 * The ways into a trip summary (Batch 259, plan 3.6 D). Nothing new on Home.
 *  - Notes, above the notes, in place of the old promise line: "Write a summary of your trip ›" and what it is, or, once
 *    one is written, "Your trip summary ›" and when it was written or what is new since.
 *  - Photos, one quiet row after the last photo: "A summary of your trip, with these photos ›".
 * Each opens the person's one summary when they have one, and the list when they have more (fix R, Dec 30 2026: the row
 * opened whichever was opened last, a two-day summary with no notes in it). The words about what is new speak of the
 * summary that covers the most days. With no signal the row still shows and opens the choices.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listSummaries, whenWords, mostDays, type SummaryRow } from "../../lib/tripSummaries";

const plural = (n: number, w: string) => `${n} new ${w}${n === 1 ? "" : "s"}`;
/** What is new since a summary was written; `named` puts the summary's own title first, for someone with several */
function sinceWords(s: SummaryRow, named: boolean): string {
  const a = s.changed?.added;
  const lead = named ? `${s.title}: ` : "";
  if (s.changed?.changed) return `${lead}${named ? "your" : "Your"} notes or photos have changed since it was written.`;
  if (a && (a.notes || a.photos)) return `${lead}${[a.notes ? plural(a.notes, "note") : "", a.photos ? plural(a.photos, "photo") : ""].filter(Boolean).join(" and ")} since it was written.`;
  if (s.writtenAt) return named ? `${s.title}, written ${whenWords(s.writtenAt)}.` : `Written ${whenWords(s.writtenAt)}.`;
  return s.status === "writing" ? `${lead}Scout is writing it.` : `${lead}${named ? "not" : "Not"} written yet.`;
}

export default function SummaryWayIn({ tripId, where }: { tripId: string | null; where: "notes" | "photos" }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<SummaryRow[]>([]);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    listSummaries(tripId).then((r) => { if (live) setRows(r.summaries || []); }).catch(() => { /* the row still opens the choices */ });
    return () => { live = false; };
  }, [tripId]);
  const one = rows.length === 1 ? rows[0] : null;
  const most = mostDays(rows);
  const go = () => navigate(one ? `/summaries/${one.id}` : "/summaries");
  if (where === "photos") {
    return (
      <button type="button" data-summary-way-in="photos" onClick={go} className="mt-8 w-full min-h-[48px] text-left text-[15px] text-[#514636] underline underline-offset-2 decoration-[#c8bba8]">
        A summary of your trip, with these photos ›
      </button>
    );
  }
  return (
    <button type="button" data-summary-way-in="notes" onClick={go} className="mb-3 w-full min-h-[56px] text-left rounded-xl bg-white border border-[#e0d8cc] px-3 py-2.5">
      <span className="block text-[16px] font-medium text-[#3a3128]">{one ? "Your trip summary ›" : most ? "Your trip summaries ›" : "Write a summary of your trip ›"}</span>
      <span className="block text-[14px] leading-snug text-[#6b5d4a] mt-0.5">{most ? sinceWords(most, !one) : "From your notes, in your own words, with your photos."}</span>
    </button>
  );
}
