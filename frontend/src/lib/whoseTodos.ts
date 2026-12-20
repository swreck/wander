/**
 * The trip's to-dos and its deadlines, read for "What changed" (Batch 232d, behind the start-simple switch only; pages/
 * HistoryPage): lib/whatChanged says from them whose a to-do line is.
 */
import { useEffect, useState } from "react";
import { api } from "./api";
import { guideData, savedGuideData, type TripGuideData } from "./guideData";
import type { WhoseTodos } from "./whatChanged";

/** This phone's copy of the plan at once, then the trip as it is now; null until the to-dos have come */
export function useWhoseTodos(tripId: string | null | undefined): WhoseTodos | null {
  const [whose, setWhose] = useState<WhoseTodos | null>(null);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    let todos: WhoseTodos["todos"] | null = null;
    let items: TripGuideData["items"] = savedGuideData(tripId)?.items || [];
    const put = () => { if (live && todos) setWhose({ todos, deadlines: items.filter((i) => i.kind === "deadline").map((i) => ({ title: i.title, date: i.date, forWhom: i.forWhom })) }); };
    api.get<WhoseTodos["todos"]>(`/sheets-sync/actions/${tripId}`).then((t) => { todos = t || []; put(); }).catch(() => { todos = []; put(); });
    guideData(tripId).then((g) => { if (g) { items = g.items || []; put(); } }).catch(() => { /* this phone's copy */ });
    return () => { live = false; };
  }, [tripId]);
  return whose;
}
