/**
 * A summary's choices (Batch 259, plan 3.6 A): which days and what kind, on one screen, one already chosen in each
 * group, and one button. "One city" and "Certain days" open in place; "Describe it yourself" opens a box in place.
 * Themes and a description need a note in the days chosen: without one their rows say so and can't be chosen.
 */
import { useMemo, useState } from "react";
import { W, type Choices, type Choice, type Kind } from "../../lib/tripSummaries";

const INK = "#3a3128", QUIET = "#6b5d4a";

function Dot({ on, off }: { on: boolean; off?: boolean }) {
  return (
    <span aria-hidden className={`mt-[3px] shrink-0 w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center ${off ? "border-[#d6ccbd]" : on ? "border-[#514636]" : "border-[#b5a893]"}`}>
      {on && <span className="w-[10px] h-[10px] rounded-full bg-[#514636]" />}
    </span>
  );
}

export function Row({ on, off, onPick, label, right, under, open, testid }: { on: boolean; off?: boolean; onPick: () => void; label: string; right?: string | null; under?: string | null; open?: boolean; testid?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-disabled={off || undefined} disabled={off} onClick={onPick} data-choice={testid}
      className="w-full min-h-[48px] py-2.5 flex items-start gap-3 text-left disabled:cursor-default">
      <Dot on={on} off={off} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[16px] leading-snug" style={{ color: off ? "#9c8e7a" : INK }}>{label}{open !== undefined ? <span aria-hidden className="text-[#9c8e7a]"> {open ? "⌄" : "›"}</span> : null}</span>
          {right && <span className="shrink-0 text-[14px] tabular-nums" style={{ color: QUIET }}>{right}</span>}
        </span>
        {under && <span className="block text-[14px] leading-snug mt-0.5" style={{ color: off ? "#9c8e7a" : QUIET }}>{under}</span>}
      </span>
    </button>
  );
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export default function ChoicesForm({ choices, busy, onWrite, error }: { choices: Choices; busy: boolean; onWrite: (c: Choice) => void; error: string | null }) {
  const [days, setDays] = useState<"trip" | "city" | "days">("trip");
  const [city, setCity] = useState<string | null>(null);
  const first = choices.days[0]?.date || "", last = choices.days[choices.days.length - 1]?.date || "";
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(last);
  const [kind, setKind] = useState<Kind>("facts");
  const [own, setOwn] = useState("");
  // (the notes in the days chosen: themes and a description need one)
  const chosenDays = useMemo(() => {
    if (days === "trip") return choices.days;
    if (days === "city") return choices.days.filter((d) => city && d.city === city);
    const a = from <= to ? from : to, b = from <= to ? to : from;
    return choices.days.filter((d) => d.date >= a && d.date <= b);
  }, [days, city, from, to, choices.days]);
  const notesIn = chosenDays.reduce((n, d) => n + d.notes, 0);
  const anyIn = chosenDays.some((d) => d.notes || d.photos);
  const noNotes = notesIn === 0;
  const kindNow: Kind = noNotes ? "facts" : kind;
  const ready = anyIn && (days !== "city" || !!city) && (kindNow !== "own" || !!own.trim());
  const write = () => {
    if (!ready || busy) return;
    const c: Choice = days === "trip" ? { spanKind: "trip", kind: kindNow }
      : days === "city" ? { spanKind: "city", spanCity: city, kind: kindNow }
      : { spanKind: from === to ? "day" : "days", spanFrom: from <= to ? from : to, spanTo: from <= to ? to : from, kind: kindNow };
    if (kindNow === "own") c.ownWords = own.trim();
    onWrite(c);
  };
  const trip = choices.trip!;

  return (
    <div data-summary-choices>
      <h2 className="text-[15px] font-medium mt-6 mb-1" style={{ color: INK }}>{W.whichDays}</h2>
      <div role="radiogroup" aria-label={W.whichDays}>
        <Row testid="trip" on={days === "trip"} onPick={() => setDays("trip")} label={trip.title === "The whole trip" ? "The whole trip" : "The whole trip so far"} right={trip.dates} />
        <Row testid="city" on={days === "city"} open={days === "city"} onPick={() => { setDays("city"); if (!city && choices.cities.length === 1) setCity(choices.cities[0].city); }} label={W.oneCity} />
        {days === "city" && (
          <div className="pl-8 -mt-1 mb-1" role="radiogroup" aria-label={W.oneCity} data-summary-cities>
            {choices.cities.map((c) => (
              <Row key={c.city} testid={`city:${c.city}`} on={city === c.city} onPick={() => setCity(c.city)} label={c.city}
                under={`${c.dates} · ${plural(c.notes, "note")}, ${plural(c.photos, "photo")}`} />
            ))}
          </div>
        )}
        <Row testid="days" on={days === "days"} open={days === "days"} onPick={() => setDays("days")} label={W.certainDays} />
        {days === "days" && (
          <div className="pl-8 pb-2 flex gap-3" data-summary-dates>
            <label className="flex-1 min-w-0 text-[13px]" style={{ color: QUIET }}>From
              <input type="date" value={from} min={first} max={last} onChange={(e) => e.target.value && setFrom(e.target.value)}
                className="mt-1 block w-full min-h-[44px] rounded-lg bg-white border border-[#e0d8cc] px-2 text-[16px]" style={{ color: INK }} />
            </label>
            <label className="flex-1 min-w-0 text-[13px]" style={{ color: QUIET }}>To
              <input type="date" value={to} min={first} max={last} onChange={(e) => e.target.value && setTo(e.target.value)}
                className="mt-1 block w-full min-h-[44px] rounded-lg bg-white border border-[#e0d8cc] px-2 text-[16px]" style={{ color: INK }} />
            </label>
          </div>
        )}
      </div>

      <h2 className="text-[15px] font-medium mt-5 mb-1" style={{ color: INK }}>{W.whatKind}</h2>
      <div role="radiogroup" aria-label={W.whatKind}>
        <Row testid="facts" on={kindNow === "facts"} onPick={() => setKind("facts")} label={W.facts} under={W.factsUnder} />
        <Row testid="themes" on={kindNow === "themes"} off={noNotes} onPick={() => setKind("themes")} label={W.themes} under={noNotes ? W.noNotesHere : null} />
        <Row testid="own" on={kindNow === "own"} off={noNotes} open={noNotes ? undefined : kindNow === "own"} onPick={() => setKind("own")} label={W.own} under={noNotes ? W.noNotesHere : null} />
        {kindNow === "own" && (
          <div className="pl-8 pb-1">
            <textarea value={own} onChange={(e) => setOwn(e.target.value)} placeholder={W.ownPlaceholder} rows={3} maxLength={500} aria-label={W.own} data-summary-own
              className="w-full rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[16px] leading-snug placeholder:text-[#9c8e7a]" style={{ color: INK }} />
          </div>
        )}
      </div>

      {!anyIn && <p className="mt-3 text-[14px]" style={{ color: QUIET }}>A summary is written from your notes and photos. You have none in these days.</p>}
      {error && <p role="alert" className="mt-3 text-[14px] text-[#8a3a1a]">{error}</p>}
      <button type="button" data-summary-write onClick={write} disabled={!ready || busy}
        className="mt-5 w-full min-h-[50px] rounded-xl bg-[#514636] text-white text-[16px] font-medium disabled:opacity-40">{W.writeIt}</button>
    </div>
  );
}
