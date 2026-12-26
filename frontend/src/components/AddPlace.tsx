/**
 * A real place on a day (Batch 254, Dec 26 2026). The moment: lunch in Hué, someone read about the salt coffee there and
 * says "let's go at 3". Ken opens the day, taps "+ Add a place or a plan", types the café's name, taps "Find this place",
 * picks it, sets 3:00 PM and adds it. At 2:40 PM Larisa opens today, sees the line, copies the address into Grab.
 *
 * AddPlaceForm: the day's form. "What's the plan?" keeps the person's own words (a walk by the river goes on as it always
 * has); once three letters are typed, "Find this place" looks the words up near that day's city (a Google Maps link
 * pasted there is read first). A picked place shows as a small card with "Not this place". What is said about the time
 * (closed then, the plan's own line near it) is a warning, never a block.
 * PlaceOnLine: the place parts of the added line, as a place line of the plan has them: its photo, that day's hours, its
 * address with Copy address and Paste in Grab, About this place, and the way there to that exact place.
 * Every hook sits above every early return.
 */
import { useRef, useState } from "react";
import { api } from "../lib/api";
import { addBody, findOutcome, findShows, formWarnings, placeMapsHref, FIND_WORDS, NO_SIGNAL, MAPS_DOWN, type FoundMatch, type FindAnswer } from "../lib/placeDay";
import type { PlaceHit } from "../lib/placePhotos";
import MomentPhoto from "./MomentPhoto";
import PlaceGallery from "./PlaceGallery";
import AboutPlaceButton from "./PlaceAbout";
import AddressCopy from "./AddressCopy";
import GetThere from "./GetThere";

/** A clock time held to its AM/PM (a no-break space), so a narrow column breaks before the time, never inside it */
const keepClock = (s: string) => s.replace(/(\d) ([AP]M)\b/g, "$1 $2");

/** A choice as the day's list sends it, with its place when it has one (routes/dayChoices.ts) */
export interface ChoicePlace { placeId: string; name: string | null; address: string | null; rowId?: string | null; hit?: PlaceHit | null; hoursWords?: string | null; closedWords?: string | null;
  /** how far from that night's hotel, in the finder's words ("About 1.5 km from …"); none when the hotel has no point */
  howFar?: string | null }

export function AddPlaceForm({ tripId, date, lines, note, onAdded, onCancel, onStep }: {
  tripId: string; date: string;
  /** the day's lines with a time, for "The plan has … at …" */
  lines: { time: string | null; title: string }[];
  /** under the time: who sees it */
  note: string;
  /** after the add: what the server answered (or the phone kept, with no signal), and the words to say */
  onAdded: (r: { choice: any; queued: boolean; already: boolean; body: ReturnType<typeof addBody> }) => void;
  onCancel: () => void;
  /** a new step in the form (new words, a new search, a pick, a drop): the day page lets "That's already on this day" go */
  onStep?: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [time, setTime] = useState("");
  const [finding, setFinding] = useState(false);
  const [outcome, setOutcome] = useState<ReturnType<typeof findOutcome> | null>(null);
  const [picked, setPicked] = useState<FoundMatch | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  // (one search at a time: a second tap while one is out is the same search)
  const asking = useRef(false);

  async function find() {
    if (asking.current || !findShows(draft)) return;
    onStep?.();
    asking.current = true;
    setFinding(true); setOutcome(null); setFailed(null);
    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) { setOutcome(findOutcome({ ok: false, signal: false })); return; }
      const body = await api.get<FindAnswer>(`/day-choices/${tripId}/find?date=${encodeURIComponent(date)}&words=${encodeURIComponent(draft.trim())}`);
      setOutcome(findOutcome({ ok: true, body }));
    } catch (e: any) {
      // (no answer at all: no signal; an answer that says no: Maps didn't answer, or the words the server gave)
      if (e?.status === 400 && typeof e?.body?.error === "string") setOutcome({ kind: "none", words: e.body.error });
      else setOutcome(findOutcome({ ok: false, signal: typeof e?.status === "number" }));
    } finally {
      asking.current = false;
      setFinding(false);
    }
  }

  async function add() {
    const body = addBody({ date, draft, time, picked });
    if (!body.text || saving) return;
    setSaving(true); setFailed(null);
    try {
      const r = await api.post<any>(`/day-choices/${tripId}`, body);
      onAdded({ choice: r, queued: !!r?._queued, already: !!r?.already, body });
    } catch (e: any) {
      setFailed(typeof e?.body?.error === "string" && e.status === 400 ? e.body.error : "That didn't save. Try again?");
    } finally {
      setSaving(false);
    }
  }

  const warnings = formWarnings({ picked, date, time, lines });
  const canAdd = !!(draft.trim() || picked) && !saving;
  return (
    <div className="mt-3 bg-white rounded-xl border border-[#e0d8cc] p-3 scroll-mb-40" data-add-form
      ref={(el) => { if (el && !el.dataset.shown) { el.dataset.shown = "1"; requestAnimationFrame(() => el.scrollIntoView({ block: "nearest", behavior: "smooth" })); } }}>
      <label className="block text-sm text-[#3a3128] mb-1" htmlFor="day-plan">What's the plan?</label>
      <input
        id="day-plan" value={draft} autoFocus
        // (new words: what was found for the old ones goes, and "Find this place" is there again; a picked place stays)
        onChange={(e) => { setDraft(e.target.value); onStep?.(); if (!picked) setOutcome(null); }}
        onKeyDown={(e) => { if (e.key === "Enter") add(); }}
        // (no names — a fixed "Ken and Andy" named Andy on days he's still at home; round 12)
        placeholder="A walk by the river after dinner"
        className="w-full min-h-[44px] px-3 rounded-lg border border-[#e0d8cc] text-[16px] text-[#3a3128] placeholder-[#c8bba8] focus:outline-none focus:ring-1 focus:ring-[#a89880]"
      />
      {/* "Find this place": once three letters are typed, and while no place is picked */}
      {!picked && findShows(draft) && !outcome && (
        <button type="button" onClick={find} disabled={finding} data-find-place
          className="inline-flex items-center gap-1.5 min-h-[44px] text-sm text-[#514636] underline underline-offset-2 disabled:no-underline disabled:text-[#6b5d4a]">
          {finding ? <span role="status">Looking for it on Maps…</span> : FIND_WORDS}
        </button>
      )}
      {outcome?.kind === "none" && (
        <div className="mt-2" data-find-none>
          <p className="text-sm text-[#6b5d4a]" role="status">{outcome.words}</p>
          {/* (no signal, or Maps gave no answer: the same words again, when the person wants; other words bring back
              "Find this place" by themselves) */}
          {(outcome.words === NO_SIGNAL || outcome.words === MAPS_DOWN) && (
            <button type="button" onClick={find} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2" data-find-again>Try again</button>
          )}
        </div>
      )}
      {outcome?.kind === "found" && !picked && (
        <ul className="mt-2 rounded-lg border border-[#e0d8cc] divide-y divide-[#efe9df] overflow-hidden" data-find-matches aria-label="Places Maps found">
          {outcome.matches.map((m) => (
            <li key={m.placeId}>
              <button type="button" onClick={() => { setPicked(m); onStep?.(); }} data-find-match className="w-full text-left px-3 py-2.5 min-h-[44px] bg-white active:bg-[#f6f1e8]">
                <span className="block text-[15px] leading-snug font-medium text-[#3a3128] [overflow-wrap:anywhere]">{m.name}</span>
                {m.address && <span className="block text-[13px] leading-snug text-[#514636] mt-0.5 [overflow-wrap:anywhere]">{m.address}</span>}
                {m.hoursWords && <span className="block text-[13px] leading-snug text-[#6b5d4a] mt-0.5">{keepClock(m.hoursWords)}</span>}
                {m.howFar && <span className="block text-[13px] leading-snug text-[#6b5d4a] mt-0.5">{m.howFar}</span>}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => { setOutcome(null); onStep?.(); }} data-find-none-of-these className="w-full text-left px-3 min-h-[44px] text-sm text-[#514636] bg-white">None of these</button>
          </li>
        </ul>
      )}
      {picked && (
        <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 pt-2.5 pb-1" data-picked-place>
          <p className="text-[15px] leading-snug font-medium text-[#3a3128] [overflow-wrap:anywhere]">{picked.name}</p>
          {picked.address && <p className="text-[13px] leading-snug text-[#514636] mt-0.5 [overflow-wrap:anywhere]">{picked.address}</p>}
          {picked.hoursWords && <p className="text-[13px] leading-snug text-[#6b5d4a] mt-0.5">{keepClock(picked.hoursWords)}</p>}
          {picked.howFar && <p className="text-[13px] leading-snug text-[#6b5d4a] mt-0.5">{picked.howFar}</p>}
          <button type="button" onClick={() => { setPicked(null); setOutcome(null); onStep?.(); }} data-not-this-place className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Not this place</button>
        </div>
      )}
      <div className="flex items-center gap-2 mt-2">
        <label className="text-sm text-[#6b5d4a]" htmlFor="day-plan-time">Time</label>
        <input id="day-plan-time" type="time" value={time} onChange={(e) => setTime(e.target.value)}
          className="min-h-[44px] px-2 rounded-lg border border-[#e0d8cc] text-[16px] text-[#3a3128]" />
        <span className="text-xs text-[#6b5d4a]">optional</span>
      </div>
      {warnings.map((w) => <p key={w} className="text-sm text-[#8a5a1a] mt-1.5" data-add-warning>{keepClock(w)}</p>)}
      <p className="text-xs text-[#6b5d4a] mt-2">{note}</p>
      {failed && <p className="text-sm text-[#8a3a1a] mt-1.5" role="status">{failed}</p>}
      <div className="flex gap-2 mt-2">
        <button onClick={add} disabled={!canAdd} className="min-h-[44px] px-4 rounded-lg bg-[#514636] text-white text-sm disabled:opacity-40">
          {saving ? "Adding…" : "Add to this day"}
        </button>
        <button onClick={onCancel} className="min-h-[44px] px-4 text-sm text-[#514636]">Cancel</button>
      </div>
    </div>
  );
}

/** The place parts of a plan added with a real place: its photo, that day's hours (and a warning for its time), its
 *  address with Copy address and Paste in Grab, About this place, and the way there to that exact place by Google's id
 *  (no "Maps will search for": it is the place itself). `past`: a day gone, Maps alone. */
/** The place's own name under the person's words, when they are other words ("Salt coffee with Mira", at Cà Phê Muối):
 *  "At Cà Phê Muối". Null when the words are its name. */
export function placeNameWords(place: ChoicePlace, text: string): string | null {
  if (!place.name) return null;
  const flat = (s: string) => s.normalize("NFC").trim().toLowerCase();
  return flat(text) === flat(place.name) ? null : `At ${place.name}`;
}

export function PlaceOnLine({ place, text, past }: { place: ChoicePlace; text: string; past: boolean }) {
  const [open, setOpen] = useState(false);
  const name = place.name || text;
  const href = placeMapsHref({ placeId: place.placeId, name: place.name || text });
  return (
    <div data-added-place>
      {place.hit && <MomentPhoto hit={place.hit} title={name} onOpen={() => setOpen(true)} />}
      {place.hoursWords && <p className="text-sm text-[#6b5d4a] mt-1.5" data-place-hours>{keepClock(place.hoursWords)}</p>}
      {place.closedWords && <p className="text-sm text-[#8a5a1a] mt-0.5" data-place-closed>{keepClock(place.closedWords)}</p>}
      {/* (how far from that night's hotel, one quiet line under the address: Larisa at 2:40 PM chooses Walk or Taxi by it) */}
      {place.address && <AddressCopy address={place.address} name={name} className="mt-1.5" under={place.howFar || null} />}
      {place.rowId && <AboutPlaceButton id={place.rowId} title={name} hit={place.hit ?? null} />}
      <GetThere href={href} name={name} mapOnly={past} className="mt-1" />
      {open && place.hit && <PlaceGallery hit={place.hit} title={name} time={null} map={null} onClose={() => setOpen(false)} />}
    </div>
  );
}
