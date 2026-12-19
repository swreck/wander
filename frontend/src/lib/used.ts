/**
 * What a person has used (Batch 224, start-simple-plan.md): kept per person on Wander, in their preferences as `used`
 * (a plain object of dates), and mirrored on the phone so the bar draws at once. Written the way the tour's record is
 * (components/WelcomeOnce.tsx): read, merge, patch only `used`; Wander merges preferences' top-level keys. A failed patch
 * is tried again on the next open; the phone's copy shows meanwhile. Nothing here does anything while the start-simple
 * switch is off.
 */
import { useEffect, useState } from "react";
import { api } from "./api";
import { START_SIMPLE } from "./startSimple";
import { mergeUsed, usedAhead, type Used } from "./barFor";

export type UsedKey = "notes" | "budget" | "convert" | "phrases" | "scout";
export const USED_CHANGED = "wander:used-changed";
/** Scout opens with these words waiting in its box, never sent (Scout's tip "Ask that") */
export const SCOUT_DRAFT = "wander:scout-draft";
const key = (id: string) => `wander:used:${id}`;
// (the person signed in on this phone, as useUsed last heard it)
let who: string | null = null;

/** The phone's copy of this person's record; {} when none, or with the switch off */
export function usedNow(id: string | null = who): Used {
  if (!START_SIMPLE || !id) return {};
  try { return (JSON.parse(localStorage.getItem(key(id)) || "null") as Used | null) || {}; } catch { return {}; }
}
function keep(id: string, u: Used) {
  try { localStorage.setItem(key(id), JSON.stringify(u)); } catch { /* private window: this page's memory only */ }
  try { window.dispatchEvent(new Event(USED_CHANGED)); } catch { /* no window */ }
}
/** The phone's date, for the record ("2026-12-23") */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Wander's copy merged with the phone's; sent back only when the phone holds something Wander lacks */
let syncing: Promise<void> | null = null;
async function sync(id: string): Promise<void> {
  if (syncing) { await syncing; }
  syncing = (async () => {
    try {
      const cur = (await api.get<{ preferences?: Record<string, unknown> | null }>(`/auth/travelers/${id}`))?.preferences || {};
      const theirs = ((cur as { used?: Used }).used || {}) as Used;
      const mine = usedNow(id);
      const both = mergeUsed(mine, theirs);
      if (JSON.stringify(both) !== JSON.stringify(mine)) keep(id, both);
      // (only `used` is sent: Wander keeps the rest of their preferences as it is)
      if (usedAhead(mine, theirs)) await api.patch(`/auth/travelers/${id}`, { preferences: { used: both } });
    } catch { /* no signal: the phone's copy holds, and goes on the next open */ }
  })();
  try { await syncing; } finally { syncing = null; }
}

/** The first use of a thing: kept on the phone at once, then on Wander */
export function markUsed(k: UsedKey) {
  if (!START_SIMPLE || !who) return;
  const u = usedNow(who);
  if (u[k]) return;
  keep(who, { ...u, [k]: today() });
  void sync(who);
}
/** The bar's line said for these buttons (said once ever) */
export function markTold(keys: string[], on: string = today()) {
  if (!START_SIMPLE || !who || !keys.length) return;
  const u = usedNow(who);
  const told = { ...(u.told || {}) };
  for (const k of keys) told[k] ??= on;
  keep(who, { ...u, told });
  void sync(who);
}
/** One of Scout's tips shown, on the trip's date */
export function markTip(k: string, on: string) {
  if (!START_SIMPLE || !who) return;
  const u = usedNow(who);
  if (u.tip?.[k]) return;
  keep(who, { ...u, tip: { ...(u.tip || {}), [k]: on } });
  void sync(who);
}

/** This person's record, kept current: the phone's copy at once, merged with Wander's once on each open */
export function useUsed(id: string | null | undefined): Used {
  const [u, setU] = useState<Used>(() => (id ? usedNow(id) : {}));
  useEffect(() => {
    if (!START_SIMPLE || !id) return;
    who = id;
    setU(usedNow(id));
    void sync(id);
    const on = () => setU(usedNow(id));
    window.addEventListener(USED_CHANGED, on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener(USED_CHANGED, on); window.removeEventListener("storage", on); };
  }, [id]);
  return u;
}
