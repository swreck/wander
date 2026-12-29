/**
 * The two sheets under a summary's title (Batch 259, plan 3.6 C): which days, and what kind. The same choices as the
 * first screen; picking one opens that summary if it is written, or writes it. So one day or one city is two taps from
 * any summary. Each sheet closes on the phone's Back (useBackToClose).
 */
import { useState, type ReactNode } from "react";
import useBackToClose from "../../hooks/useBackToClose";
import { W, type Choices, type Kind, type SpanKind } from "../../lib/tripSummaries";
import { Row } from "./Choices";

const INK = "#3a3128", QUIET = "#6b5d4a";

function Sheet({ title, onClose, children, name }: { title: string; onClose: () => void; children: ReactNode; name: string }) {
  useBackToClose(true, onClose);
  return (
    <div className="fixed inset-0 z-50" data-summary-sheet={name}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/30" />
      <div role="dialog" aria-label={title} className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-[#faf8f5] px-4 pt-2"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div aria-hidden className="mx-auto mb-2 h-[5px] w-[38px] rounded-full bg-[#d6ccbd]" />
        <div className="flex items-center justify-between min-h-[44px]">
          <h2 className="text-[17px] font-medium" style={{ color: INK }}>{title}</h2>
          <button type="button" onClick={onClose} className="min-h-[44px] px-2 -mr-2 text-[15px]" style={{ color: "#514636" }}>{W.cancel}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type DaysPick = { spanKind: SpanKind; spanCity?: string | null; spanFrom?: string | null; spanTo?: string | null };

export function DaysSheet({ choices, now, onPick, onClose }: { choices: Choices; now: DaysPick; onPick: (p: DaysPick) => void; onClose: () => void }) {
  const first = choices.days[0]?.date || "", last = choices.days[choices.days.length - 1]?.date || "";
  const [certain, setCertain] = useState(now.spanKind === "days");
  const [from, setFrom] = useState(now.spanKind === "days" && now.spanFrom ? now.spanFrom : first);
  const [to, setTo] = useState(now.spanKind === "days" && now.spanTo ? now.spanTo : last);
  const is = (p: DaysPick) => p.spanKind === now.spanKind && (p.spanCity ?? null) === (now.spanCity ?? null) && (p.spanKind !== "day" || p.spanFrom === now.spanFrom);
  return (
    <Sheet title={W.whichDays} onClose={onClose} name="days">
      <div role="radiogroup" aria-label={W.whichDays}>
        {choices.trip && <Row testid="trip" on={is({ spanKind: "trip" })} onPick={() => onPick({ spanKind: "trip" })} label={choices.trip.title} right={choices.trip.dates} />}
        {choices.cities.length > 1 && choices.cities.map((c) => (
          <Row key={c.city} testid={`city:${c.city}`} on={is({ spanKind: "city", spanCity: c.city })} onPick={() => onPick({ spanKind: "city", spanCity: c.city })} label={c.city} right={c.dates} />
        ))}
        {choices.days.map((d) => (
          <Row key={d.date} testid={`day:${d.date}`} on={is({ spanKind: "day", spanFrom: d.date })} onPick={() => onPick({ spanKind: "day", spanFrom: d.date, spanTo: d.date })} label={d.heading} />
        ))}
        <Row testid="days" on={certain} open={certain} onPick={() => setCertain(true)} label={W.certainDays} />
        {certain && (
          <div className="pl-8 pb-2">
            <div className="flex gap-3">
              <label className="flex-1 min-w-0 text-[13px]" style={{ color: QUIET }}>From
                <input type="date" value={from} min={first} max={last} onChange={(e) => e.target.value && setFrom(e.target.value)} className="mt-1 block w-full min-h-[44px] rounded-lg bg-white border border-[#e0d8cc] px-2 text-[16px]" style={{ color: INK }} />
              </label>
              <label className="flex-1 min-w-0 text-[13px]" style={{ color: QUIET }}>To
                <input type="date" value={to} min={first} max={last} onChange={(e) => e.target.value && setTo(e.target.value)} className="mt-1 block w-full min-h-[44px] rounded-lg bg-white border border-[#e0d8cc] px-2 text-[16px]" style={{ color: INK }} />
              </label>
            </div>
            <button type="button" data-summary-sheet-write onClick={() => { const a = from <= to ? from : to, b = from <= to ? to : from; onPick(a === b ? { spanKind: "day", spanFrom: a, spanTo: a } : { spanKind: "days", spanFrom: a, spanTo: b }); }}
              className="mt-3 w-full min-h-[48px] rounded-xl bg-[#514636] text-white text-[16px] font-medium">{W.writeIt}</button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

export function KindSheet({ now, notes, onPick, onClose }: { now: { kind: Kind; ownWords: string | null }; notes: number; onPick: (k: Kind, ownWords?: string) => void; onClose: () => void }) {
  const [own, setOwn] = useState(now.kind === "own" ? now.ownWords || "" : "");
  const [ownOpen, setOwnOpen] = useState(now.kind === "own");
  const none = notes === 0;
  return (
    <Sheet title={W.whatKind} onClose={onClose} name="kind">
      <div role="radiogroup" aria-label={W.whatKind}>
        <Row testid="facts" on={now.kind === "facts"} onPick={() => onPick("facts")} label={W.facts} under={W.factsUnder} />
        <Row testid="themes" on={now.kind === "themes"} off={none} onPick={() => onPick("themes")} label={W.themes} under={none ? W.noNotesHere : null} />
        <Row testid="own" on={ownOpen} off={none} open={none ? undefined : ownOpen} onPick={() => setOwnOpen(true)} label={W.own} under={none ? W.noNotesHere : null} />
        {ownOpen && !none && (
          <div className="pl-8 pb-2">
            <textarea value={own} onChange={(e) => setOwn(e.target.value)} placeholder={W.ownPlaceholder} rows={3} maxLength={500} aria-label={W.own}
              className="w-full rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[16px] leading-snug placeholder:text-[#9c8e7a]" style={{ color: INK }} />
            <button type="button" data-summary-sheet-write disabled={!own.trim()} onClick={() => onPick("own", own.trim())}
              className="mt-2 w-full min-h-[48px] rounded-xl bg-[#514636] text-white text-[16px] font-medium disabled:opacity-40">{W.writeIt}</button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
