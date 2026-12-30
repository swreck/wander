/**
 * A summary's choices (Batch 259, plan 3.6 A): which days and what kind, on one screen, one already chosen in each
 * group, and one button. "One city" and "Certain days" open in place; "Describe it yourself" opens a box in place.
 * Themes and a description need a note in the days chosen: without one their rows say so and can't be chosen.
 */
import { useMemo, useState } from "react";
import { W, dayChip, dayLong, type Choices, type Choice, type Kind } from "../../lib/tripSummaries";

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

/** "Certain days" as the trip's days to tap (fix S, Dec 30 2026: two date fields under "From" and "To"). The days are
 *  those with a note or a photo. One tap is that day; a second tap on another day makes it from the one to the other;
 *  a tap after that starts again from the day tapped. */
export function DayPicker({ days, from, to, onPick }: { days: { date: string }[]; from: string | null; to: string | null; onPick: (from: string, to: string) => void }) {
  const tap = (d: string) => {
    if (!from || from !== to || d === from) { onPick(d, d); return; }
    onPick(d < from ? d : from, d < from ? from : d);
  };
  const months = new Set(days.map((x) => x.date.slice(0, 7))).size > 1;
  const said = !from || !to ? "Tap a day. Tap a second day for more than one."
    : from === to ? `${dayLong(from)}. Tap a second day for more than one.`
    : `${dayLong(from)} to ${dayLong(to)}`;
  return (
    <div data-summary-dates>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={W.certainDays}>
        {days.map((x, i) => {
          const on = !!from && !!to && x.date >= from && x.date <= to;
          const end = x.date === from || x.date === to;
          const month = months && (i === 0 || x.date.slice(0, 7) !== days[i - 1].date.slice(0, 7));
          return (
            <span key={x.date} className="contents">
              {month && <span className="basis-full text-[13px] mt-1" style={{ color: QUIET }}>{new Date(`${x.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })}</span>}
              <button type="button" data-day={x.date} aria-pressed={on} onClick={() => tap(x.date)}
                className={`min-w-[64px] h-[44px] px-2.5 rounded-full border text-[15px] tabular-nums ${end ? "bg-[#514636] border-[#514636] text-white" : on ? "bg-[#ebe3d6] border-[#d6ccbd]" : "bg-white border-[#e0d8cc]"}`}
                style={end ? undefined : { color: INK }}>{dayChip(x.date)}</button>
            </span>
          );
        })}
      </div>
      <p data-summary-dates-said className="mt-2 text-[14px] leading-snug" style={{ color: QUIET }} aria-live="polite">{said}</p>
    </div>
  );
}

export default function ChoicesForm({ choices, busy, onWrite, error }: { choices: Choices; busy: boolean; onWrite: (c: Choice) => void; error: string | null }) {
  const [days, setDays] = useState<"trip" | "city" | "days">("trip");
  const [city, setCity] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind>("facts");
  const [own, setOwn] = useState("");
  // (the notes in the days chosen: themes and a description need one)
  const chosenDays = useMemo(() => {
    if (days === "trip") return choices.days;
    if (days === "city") return choices.days.filter((d) => city && d.city === city);
    if (!from || !to) return [];
    return choices.days.filter((d) => d.date >= from && d.date <= to);
  }, [days, city, from, to, choices.days]);
  const notesIn = chosenDays.reduce((n, d) => n + d.notes, 0);
  const anyIn = chosenDays.some((d) => d.notes || d.photos);
  const picked = days === "trip" || (days === "city" ? !!city : !!from && !!to);
  const noNotes = picked && notesIn === 0;
  const kindNow: Kind = noNotes ? "facts" : kind;
  const ready = picked && anyIn && (kindNow !== "own" || !!own.trim());
  const write = () => {
    if (!ready || busy) return;
    const c: Choice = days === "trip" ? { spanKind: "trip", kind: kindNow }
      : days === "city" ? { spanKind: "city", spanCity: city, kind: kindNow }
      : { spanKind: from === to ? "day" : "days", spanFrom: from, spanTo: to, kind: kindNow };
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
          <div className="pl-8 pb-2">
            <DayPicker days={choices.days} from={from} to={to} onPick={(a, b) => { setFrom(a); setTo(b); }} />
          </div>
        )}
      </div>

      <h2 className="text-[15px] font-medium mt-5 mb-1" style={{ color: INK }}>{W.whatKind}</h2>
      <div role="radiogroup" aria-label={W.whatKind}>
        <Row testid="facts" on={kindNow === "facts"} onPick={() => setKind("facts")} label={W.facts} under={W.factsUnder} />
        <Row testid="themes" on={kindNow === "themes"} off={noNotes} onPick={() => setKind("themes")} label={W.themes} under={noNotes ? W.noNotesHere : kindNow === "themes" ? W.themesUnder : null} />
        <Row testid="own" on={kindNow === "own"} off={noNotes} open={noNotes ? undefined : kindNow === "own"} onPick={() => setKind("own")} label={W.own} under={noNotes ? W.noNotesHere : null} />
        {kindNow === "own" && (
          <div className="pl-8 pb-1">
            <textarea value={own} onChange={(e) => setOwn(e.target.value)} placeholder={W.ownPlaceholder} rows={3} maxLength={500} aria-label={W.own} data-summary-own
              className="w-full rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[16px] leading-snug placeholder:text-[#9c8e7a]" style={{ color: INK }} />
          </div>
        )}
      </div>

      {picked && !anyIn && <p className="mt-3 text-[14px]" style={{ color: QUIET }}>A summary is written from your notes and photos. You have none in these days.</p>}
      {error && <p role="alert" className="mt-3 text-[14px] text-[#8a3a1a]">{error}</p>}
      <button type="button" data-summary-write onClick={write} disabled={!ready || busy}
        className="mt-5 w-full min-h-[50px] rounded-xl bg-[#514636] text-white text-[16px] font-medium disabled:opacity-40">{W.writeIt}</button>
    </div>
  );
}
