/**
 * The ways into Scout's story of your trip (Batch 264, plan batch-264-notes.md section 2.8; Batch 259's places kept).
 * Nothing new on Home.
 *  - Notes, above the notes: "Scout's story of your trip ›", and under it what Scout will do (never told), that it is
 *    telling now, how far it is told and how many more days are over, or that notes or photos changed since.
 *  - Photos, one quiet row after the last photo: "Scout's story of your trip, with these photos ›".
 * Each opens the person's story when they have one, else its first screen. With no signal the row still shows and opens.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { storyRow, rowLine, W, type StoryRow } from "../../lib/tripSummaries";

export default function SummaryWayIn({ tripId, where }: { tripId: string | null; where: "notes" | "photos" }) {
  const navigate = useNavigate();
  const [row, setRow] = useState<StoryRow | null>(null);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    storyRow(tripId).then((r) => { if (live) setRow(r); }).catch(() => { /* the row still opens the story's first screen */ });
    return () => { live = false; };
  }, [tripId]);
  const go = () => navigate(row?.story ? `/summaries/${row.story.id}` : "/summaries");
  if (where === "photos") {
    return (
      <button type="button" data-summary-way-in="photos" onClick={go} className="mt-8 w-full min-h-[48px] text-left text-[15px] text-[#514636] underline underline-offset-2 decoration-[#c8bba8]">
        {W.photosRow}
      </button>
    );
  }
  return (
    <button type="button" data-summary-way-in="notes" onClick={go} className="mb-3 w-full min-h-[56px] text-left rounded-xl bg-white border border-[#e0d8cc] px-3 py-2.5">
      <span className="block text-[16px] font-medium text-[#3a3128]">{W.row}</span>
      <span className="block text-[14px] leading-snug text-[#6b5d4a] mt-0.5" data-summary-way-in-line>{rowLine(row)}</span>
    </button>
  );
}
