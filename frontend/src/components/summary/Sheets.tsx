/**
 * The two sheets under a summary's title (Batch 259, plan 3.6 C): which days, and what kind. The same choices as the
 * first screen; picking one opens that summary if it is written, or writes it. So one day or one city is two taps from
 * any summary. Each sheet closes on the phone's Back (useBackToClose).
 */
import { useEffect, useState, type ReactNode } from "react";
import useBackToClose from "../../hooks/useBackToClose";
import { lockScroll } from "../../lib/scrollLock";
import { W, type Choices, type Kind, type SpanKind } from "../../lib/tripSummaries";
import { Row, DayPicker } from "./Choices";

const INK = "#3a3128", QUIET = "#6b5d4a";

function Sheet({ title, onClose, children, name, closeWord = W.cancel }: { title: string; onClose: () => void; children: ReactNode; name: string; /** the word at its top right (Batch 261: the send sheet says "Close", its own "Cancel" stopping a PDF) */ closeWord?: string }) {
  useBackToClose(true, onClose);
  // (the page behind holds still while the sheet is up, as the app's other sheets hold it (lib/scrollLock): a finger
  // dragging on the dimmed page scrolled the summary behind; Batch 261's fresh reader found it)
  useEffect(() => lockScroll(), []);
  return (
    // (above the app's tab bar, as the app's other sheets are: at the tab bar's own layer it was drawn over the sheet's
    // foot, its last button under the bar; Batch 261's walk on the real app found it)
    <div className="fixed inset-0 z-[70]" data-summary-sheet={name}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/30 touch-none" />
      <div role="dialog" aria-label={title} className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-[#faf8f5] px-4 pt-2"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div aria-hidden className="mx-auto mb-2 h-[5px] w-[38px] rounded-full bg-[#d6ccbd]" />
        <div className="flex items-center justify-between min-h-[44px]">
          <h2 className="text-[17px] font-medium" style={{ color: INK }}>{title}</h2>
          <button type="button" onClick={onClose} className="min-h-[44px] px-2 -mr-2 text-[15px]" style={{ color: "#514636" }}>{closeWord}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type DaysPick = { spanKind: SpanKind; spanCity?: string | null; spanFrom?: string | null; spanTo?: string | null };

export function DaysSheet({ choices, now, onPick, onClose }: { choices: Choices; now: DaysPick; onPick: (p: DaysPick) => void; onClose: () => void }) {
  const [certain, setCertain] = useState(now.spanKind === "days");
  const [from, setFrom] = useState<string | null>(now.spanKind === "days" && now.spanFrom ? now.spanFrom : null);
  const [to, setTo] = useState<string | null>(now.spanKind === "days" && now.spanTo ? now.spanTo : null);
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
            <DayPicker days={choices.days} from={from} to={to} onPick={(a, b) => { setFrom(a); setTo(b); }} />
            <button type="button" data-summary-sheet-write disabled={!from || !to} onClick={() => { if (!from || !to) return; onPick(from === to ? { spanKind: "day", spanFrom: from, spanTo: from } : { spanKind: "days", spanFrom: from, spanTo: to }); }}
              className="mt-3 w-full min-h-[48px] rounded-xl bg-[#514636] text-white text-[16px] font-medium disabled:opacity-40">{W.writeIt}</button>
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
        <Row testid="themes" on={now.kind === "themes"} off={none} onPick={() => onPick("themes")} label={W.themes} under={none ? W.noNotesHere : now.kind === "themes" ? W.themesUnder : null} />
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

/** What the PDF row is doing: nothing yet, making (photos done of all), ready, or a plain sentence of why not */
export type PdfState = { at: "idle" } | { at: "making"; done: number; total: number } | { at: "ready"; file: File; pages: number } | { at: "said"; t: string };

function Glyph({ kind, quiet }: { kind: "words" | "pdf"; quiet?: boolean }) {
  return (
    <span aria-hidden className={`shrink-0 w-[36px] h-[36px] rounded-[10px] bg-white border border-[#e0d8cc] flex items-center justify-center${quiet ? " opacity-50" : ""}`}>
      {kind === "words"
        ? <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#6b5d4a" strokeWidth="1.6" strokeLinecap="round"><path d="M4 6h12M4 10h12M4 14h8" /></svg>
        : <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#6b5d4a" strokeWidth="1.5" strokeLinejoin="round"><path d="M5 2.75h7l3.25 3.25v11.25H5z" /><path d="M7.25 14.5l2.25-3 1.75 2 1-1.25 1.5 2.25z" fill="#6b5d4a" stroke="none" /><circle cx="8.6" cy="8.6" r="1.1" fill="#6b5d4a" stroke="none" /></svg>}
    </span>
  );
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/**
 * Batch 261 (plan batch-261-notes.md, section 3 D): what the send button opens. Two rows, each a whole tap target: the
 * words as text, as Send always sent them, and a PDF with the person's photos at the length on screen, made here on the
 * phone. The PDF row works in place: "Making the PDF… photo 5 of 12" with a thin bar and Cancel, then "The PDF is ready"
 * and one button that opens the iPhone's share sheet (it opens only straight from a tap, so this is a second tap). While
 * Scout writes or rewrites, the PDF row stays, quiet and not tappable, "When Scout has finished writing."; so does "The
 * words" during a first writing, when only some days are written (a rewriting sends the words already written). At
 * "Every word you wrote" a line under the title says how many notes the summary left out go with it. The phone's Back
 * closes it, and a PDF being made stops.
 */
export function SendSheet({ onClose, onWords, wordsSaid, pdfOn, wait, left, lengthName, photos, pdf, onMake, onCancel, onGo, shareFile }: {
  onClose: () => void; onWords: () => void; /** in place of the line under "The words": "Copied." (no share sheet here) or why not */ wordsSaid: string | null;
  /** a finished writing, or one Scout is writing: the PDF row shows */ pdfOn: boolean;
  /** Scout is writing: "pdf" (a rewriting; the words already written may go) or "both" (a first writing) */ wait: "pdf" | "both" | null;
  /** the notes the summary left out that this length holds */ left: number;
  /** the bar's own name for the length ("Short") */ lengthName: string;
  /** the photos a PDF at this length holds */ photos: number; pdf: PdfState; onMake: () => void; onCancel: () => void; onGo: () => void;
  /** this phone's share sheet takes a file; else the button saves it */ shareFile: boolean;
}) {
  const making = pdf.at === "making";
  const wordsWait = wait === "both";
  return (
    <Sheet title={W.sendTitle} onClose={onClose} name="send" closeWord={W.close}>
      {left > 0 && !wait && <p data-send-left className="text-[14px] leading-snug -mt-1 mb-2" style={{ color: QUIET }}>{W.sendLeft(left)}</p>}
      <div className="border-t border-[#e8e1d6]">
        <button type="button" data-send-words onClick={() => { if (!wordsWait) onWords(); }} aria-disabled={wordsWait || undefined} className="w-full min-h-[64px] py-3 flex items-center gap-3 text-left">
          <Glyph kind="words" quiet={wordsWait} />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-medium leading-snug" style={{ color: wordsWait ? QUIET : INK }}>{W.sendWords}</span>
            <span className="block text-[14px] leading-snug mt-0.5" style={{ color: wordsSaid && wordsSaid !== W.copied ? "#8a3a1a" : QUIET }}>{wordsWait ? W.sendWait : wordsSaid || W.sendWordsUnder}</span>
          </span>
        </button>
      </div>
      {pdfOn && (
        <div className="border-t border-[#e8e1d6] pb-1">
          <button type="button" data-send-pdf onClick={() => { if (!wait && (pdf.at === "idle" || pdf.at === "said")) onMake(); }} aria-disabled={!!wait || making || pdf.at === "ready" || undefined}
            className="w-full min-h-[64px] py-3 flex items-center gap-3 text-left">
            <Glyph kind="pdf" quiet={!!wait} />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-medium leading-snug" style={{ color: wait ? QUIET : INK }}>{photos ? W.pdfRow : W.pdfRowNone}</span>
              <span className="block text-[14px] leading-snug mt-0.5" style={{ color: QUIET }}>{wait ? W.sendWait : `At the length you're reading: ${lengthName}.${photos ? ` ${plural(photos, "photo")}.` : ""}`}</span>
            </span>
          </button>
          {pdf.at === "making" && (
            <div data-send-pdf-making className="pl-[48px] pb-2" role="status" aria-live="polite">
              <div className="flex items-center justify-between gap-3 min-h-[44px]">
                <span data-send-pdf-count className="text-[15px] leading-snug tabular-nums" style={{ color: INK }}>{pdf.total && pdf.done ? `Making the PDF… photo ${pdf.done} of ${pdf.total}` : "Making the PDF…"}</span>
                <button type="button" data-send-pdf-cancel onClick={onCancel} className="shrink-0 min-h-[44px] px-2 -mr-2 text-[15px]" style={{ color: "#514636" }}>{W.cancel}</button>
              </div>
              <div role="progressbar" aria-label="Making the PDF" aria-valuemin={0} aria-valuemax={pdf.total || 1} aria-valuenow={pdf.done} className="h-[3px] rounded-full bg-[#e8e1d6] overflow-hidden">
                <div className="h-full bg-[#514636] transition-[width] duration-200" style={{ width: `${pdf.total ? Math.max(4, (100 * pdf.done) / pdf.total) : 4}%` }} />
              </div>
            </div>
          )}
          {pdf.at === "ready" && (
            <div data-send-pdf-ready className="pl-[48px] pb-2">
              <p className="text-[15px] leading-snug" style={{ color: INK }}>{`The PDF is ready · ${plural(pdf.pages, "page")}`}</p>
              <button type="button" data-send-pdf-go onClick={onGo} className="mt-2 w-full min-h-[48px] rounded-xl bg-[#514636] text-white text-[16px] font-medium">{shareFile ? W.pdfGo : W.pdfSave}</button>
            </div>
          )}
          {pdf.at === "said" && <p data-send-pdf-said role="alert" className="pl-[48px] pb-2 text-[14px] leading-snug text-[#8a3a1a]">{pdf.t}</p>}
        </div>
      )}
    </Sheet>
  );
}
