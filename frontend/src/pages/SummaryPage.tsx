/**
 * Trip summaries (Batch 259; plan trip-data/december-plan/batch-259-notes.md, section 3.6). Ken (Dec 29 2026): "Trip
 * summaries: the ones that join photos to notes are not built. >> do IT!" One person's own notes, in their own words,
 * with their own photos beside them, day by day or in themes. Years ago an AI turned Ken's travel notes into "themes"
 * and lost what he said: here his words are dark and Scout's joining words gray, every day opens onto the notes it was
 * written from, and nothing is ever written over.
 *   /summaries      A. their summaries first when they have any, then the choices for another, one already chosen in
 *                      each group, and one button
 *   /summaries/:id  B. the wait, said in words; C. reading it, changing it, sending it
 * Design: Apple Journal's reading column, Polarsteps' day-by-day trip, the weather page's one screen with detail in
 * place. Every hook sits above every early return.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { PhotoViewer } from "../components/DayPhotos";
import SendGlyph from "../components/SendGlyph";
import ChoicesForm from "../components/summary/Choices";
import SectionView, { INK, QUIET } from "../components/summary/SectionView";
import { DaysSheet, KindSheet, type DaysPick } from "../components/summary/Sheets";
import {
  W, waitWords, fromLine, addedLine, whenWords, kindButton, leftOutWords, shareText, hasScoutWords, rewriting, unreachable, lastNumber,
  listSummaries, createSummary, readSummary, askChange, writeIn, writeEverything, writeRest, editSection, removeSummary,
  type SummaryView, type Choices, type SummaryRow, type Choice, type Kind,
} from "../lib/tripSummaries";

const lastTrip = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
/** A line said where the person is looking: under the top's buttons, under the two choices, at the box, at Send, or at
 *  their other summaries (fix N, Dec 30 2026: a day picked from the sheet with no signal did nothing and said nothing) */
type Where = "top" | "days" | "ask" | "send" | "others";
const failWords = (e: any) => (unreachable(e) ? W.offlineTry : W.notSent);

/** After a sheet's Back step has come off, so a move to another screen is never taken back with it */
function afterSheet(fn: () => void) {
  let done = false;
  const go = () => { if (done) return; done = true; window.removeEventListener("popstate", go); fn(); };
  window.addEventListener("popstate", go);
  setTimeout(go, 500);
}

/** The app's moving dots (Scout's chat), standing for a sentence's full stop */
function Dots() {
  return (
    <>
      <span className="sr-only">.</span>
      <span className="inline-flex gap-0.5 ml-0.5" aria-hidden>
        <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
        <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
        <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
      </span>
    </>
  );
}
/** "Scout is rewriting it" with the moving dots, then the rest of the words as written */
function Rewriting() {
  const [head, ...rest] = W.rewriting.split(". ");
  return <>{head}<Dots /> {rest.join(". ")}</>;
}

export default function SummaryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tripId, setTripId] = useState<string | null>(lastTrip);
  const [list, setList] = useState<{ summaries: SummaryRow[]; choices: Choices } | null>(null);
  const [listState, setListState] = useState<"loading" | "ready" | "unreachable">("loading");
  const [view, setView] = useState<SummaryView | null>(null);
  const [viewState, setViewState] = useState<"loading" | "ready" | "gone" | "unreachable">("loading");
  const [offline, setOffline] = useState(false);
  const [version, setVersion] = useState<number | null>(null);
  const [kick, setKick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"days" | "kind" | null>(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [ask, setAsk] = useState("");
  const [said, setSaid] = useState<{ at: Where; t: string } | null>(null);
  // (a change asked from the box on this visit: from the tap until the new writing shows, the box gives way to the wait)
  const [askedHere, setAskedHere] = useState(false);
  const askedAfter = useRef(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  // (the trip: the summary's own, else the one this phone last opened, else the one Wander says is current)
  useEffect(() => { if (view?.summary.tripId && view.summary.tripId !== tripId) setTripId(view.summary.tripId); }, [view?.summary.tripId, tripId]);
  useEffect(() => {
    if (tripId || id) return;
    let live = true;
    api.get<{ id?: string } | null>("/trips/active").then((r) => { if (live && r?.id) setTripId(r.id); }).catch(() => { if (live) setListState("unreachable"); });
    return () => { live = false; };
  }, [tripId, id]);
  // (the choices and the person's summaries: the first screen, and the sheets on a summary)
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    listSummaries(tripId).then((r) => { if (live) { setList(r); setListState("ready"); } }).catch(() => { if (live) setListState((s) => (s === "ready" ? s : "unreachable")); });
    return () => { live = false; };
  }, [tripId, kick, id]);
  // (a summary: read now, and again every 1.5 s while it is being written; with no answer it is asked again every 3 s,
  // and a lost signal is said under the wait)
  useEffect(() => {
    if (!id) return;
    let live = true;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = async () => {
      try {
        const v = await readSummary(id, version);
        if (!live) return;
        setView(v); setViewState("ready"); setOffline(false);
        if (waitWords(v)) t = setTimeout(go, 1500);
      } catch (e: any) {
        if (!live) return;
        if (e?.status === 404) { setViewState("gone"); return; }
        // (any other failure is Wander not answering, to the person: said, and asked again. The reader's walk, Dec 30
        // 2026: a gateway's 500 stopped the asking, and "2 are done" stayed with no word)
        if (unreachable(e) || e?.status >= 500) { setOffline(true); setViewState((s) => (s === "loading" ? "unreachable" : s)); }
        t = setTimeout(go, 3000);
      }
    };
    go();
    return () => { live = false; if (t) clearTimeout(t); };
  }, [id, version, kick]);
  useEffect(() => { if (said?.t !== W.copied) return; const t = setTimeout(() => setSaid(null), 3000); return () => clearTimeout(t); }, [said]);
  useEffect(() => { setLeftOpen(false); setVersionsOpen(false); setError(null); setSaid(null); setVersion(null); setAskedHere(false); }, [id]);
  // (the change asked from the box has come: the new writing, read from its top; or the reason it could not be, at the box)
  useEffect(() => {
    if (!askedHere || !view || rewriting(view)) return;
    const shownNow = view.version;
    if (shownNow && shownNow.latest && shownNow.number > askedAfter.current) {
      setAskedHere(false);
      window.scrollTo({ top: 0 });
    } else if (view.notice && view.notice.number > askedAfter.current) {
      setAskedHere(false);
      const n = view.notice;
      setSaid({ at: "ask", t: n.why === "ceiling" ? W.ceiling : n.why === "down" ? W.down : W.couldnt });
    }
  }, [askedHere, view]);

  const photoOrder = useMemo(() => {
    const ids = (view?.version?.sections || []).flatMap((s) => s.blocks.flatMap((b) => (b.type === "photos" ? b.ids : [])));
    const byId = new Map((view?.photos || []).map((p) => [p.id, p]));
    return ids.map((x) => byId.get(x)).filter((p): p is NonNullable<typeof p> => !!p);
  }, [view]);
  const photoMap = useMemo(() => new Map((view?.photos || []).map((p) => [p.id, p])), [view]);
  const noteMap = useMemo(() => new Map((view?.notes || []).map((n) => [n.id, n])), [view]);
  const closeViewer = useCallback(() => setViewing(null), []);
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/notes"));

  const write = async (c: Choice, replace: boolean) => {
    if (!tripId || busy) return;
    setBusy(true); setError(null); setSaid(null);
    try {
      const r = await createSummary(tripId, c);
      setBusy(false);
      navigate(`/summaries/${r.id}`, { replace });
    } catch (e: any) {
      setBusy(false);
      const t = e?.status === 400 && e?.body?.error ? e.body.error : failWords(e);
      setError(t);
      setSaid({ at: "days", t });
    }
  };
  const act = async (fn: () => Promise<unknown>, at: Where) => {
    setSaid(null);
    try { await fn(); setVersion(null); setKick((k) => k + 1); return true; } catch (e: any) { setSaid({ at, t: failWords(e) }); return false; }
  };
  const sendAsk = async () => {
    const v = view;
    const a = ask.trim();
    if (!v || !a || waitWords(v) || askedHere) return;
    const shown = v.version;
    askedAfter.current = lastNumber(v);
    setAskedHere(true); setSaid(null);
    try {
      await askChange(v.summary.id, a, shown && !shown.latest ? shown.number : null);
      setAsk(""); setVersion(null); setKick((k) => k + 1);
    } catch (e: any) {
      setAskedHere(false);
      setSaid({ at: "ask", t: failWords(e) });
    }
  };
  const send = async () => {
    if (!view) return;
    const t = shareText(view);
    try {
      if (navigator.share) { await navigator.share({ title: t.title, text: t.text }); return; }
    } catch (e: any) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${t.title}\n\n${t.text}`); setSaid({ at: "send", t: W.copied }); } catch { setSaid({ at: "send", t: W.notSent }); }
  };
  const saidAt = (at: Where, cls = "mt-2") => (said && said.at === at && said.t !== W.copied
    ? <p role="alert" data-summary-said={at} className={`${cls} text-[14px] leading-snug text-[#8a3a1a]`}>{said.t}</p> : null);

  // ── A. The first open: their summaries first when they have any, then the choices ──
  if (!id) {
    const c = list?.choices;
    const mine = list?.summaries || [];
    return (
      <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
        <div className="sticky top-0 z-30 bg-[#faf8f5]/95 backdrop-blur-sm px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <div className="max-w-xl mx-auto flex items-center min-h-[48px]">
            <button type="button" onClick={back} className="min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>
          </div>
        </div>
        <main className="max-w-xl mx-auto px-4" data-summary-first>
          <h1 className="text-[28px] font-light leading-tight mt-1" style={{ color: INK }}>{W.title}</h1>
          {listState === "loading" && <p className="text-[15px] mt-3" style={{ color: QUIET }} aria-live="polite">Finding your notes and photos…</p>}
          {listState === "unreachable" && <p className="text-[15px] mt-3" style={{ color: QUIET }}>{W.offline.split(".")[0]}. Try again when you have a signal.</p>}
          {c && !c.trip && (
            <>
              <p data-summary-none className="text-[16px] leading-snug mt-3" style={{ color: INK }}>{W.none}</p>
              <button type="button" onClick={() => navigate("/notes")} className="mt-3 min-h-[44px] text-[16px] font-medium underline underline-offset-2" style={{ color: "#514636" }}>{W.writeNote}</button>
            </>
          )}
          {c && c.trip && (
            <>
              {mine.length > 0 && (
                <div className="mt-4" data-summary-others>
                  <h2 className="text-[15px] font-medium mb-1" style={{ color: INK }}>{W.yours}</h2>
                  {mine.map((s) => (
                    <button key={s.id} type="button" onClick={() => navigate(`/summaries/${s.id}`)} className="w-full min-h-[52px] text-left text-[16px] border-t border-[#e8e1d6] py-2.5" style={{ color: INK }}>
                      {s.title} · {s.kindWords} ›
                      {s.writtenAt ? <span className="block text-[13px] mt-0.5" style={{ color: QUIET }}>Written {whenWords(s.writtenAt)}</span> : null}
                    </button>
                  ))}
                </div>
              )}
              {mine.length > 0 && <h2 data-summary-write-another className="text-[20px] font-light leading-snug mt-10" style={{ color: INK }}>{W.writeAnother}</h2>}
              <p className="text-[16px] leading-snug mt-2" style={{ color: QUIET }}>{W.intro}</p>
              <ChoicesForm choices={c} busy={busy} error={error} onWrite={(x) => write(x, mine.length === 0)} />
            </>
          )}
        </main>
      </div>
    );
  }

  // ── B and C. One summary ──
  const v = view;
  const wait = v ? waitWords(v) : null;
  const shown = v?.version || null;
  const latest = !shown || shown.latest;
  const leftOut = shown?.leftOut || [];
  const leftNotes = (why: "logistics" | "scout") => leftOut.filter((l) => l.why === why).map((l) => noteMap.get(l.noteId)).filter((n): n is NonNullable<typeof n> => !!n);
  const stoppedNow = (shown?.status === "stopped") || (v?.writing?.status === "stopped");
  const ceilingDay = !!shown?.sections.some((s) => s.why === "ceiling");
  const notice = v?.notice ? (v.notice.why === "ceiling" ? W.ceiling : v.notice.why === "down" ? (v.notice.first ? W.downFirst : W.down) : (v.notice.first ? W.couldntFirst : W.couldnt)) : null;
  const added = v && latest && !v.changed.changed ? addedLine(v.changed) : null;
  const spanNow: DaysPick | null = v ? { spanKind: v.summary.spanKind, spanCity: v.summary.spanCity, spanFrom: v.summary.spanFrom, spanTo: v.summary.spanTo } : null;
  const notesInSpan = v?.counts.notes ?? 0;
  // (the box gives way to the wait from the tap until the new writing shows; at the top only when it was asked elsewhere)
  const boxWaits = askedHere || rewriting(v);
  const topWait = wait && !askedHere ? wait : null;
  const themed = !!shown?.sections.some((s) => !s.day && s.key !== "more" && s.heading);
  const pickDays = (p: DaysPick) => { setSheet(null); if (!v) return; afterSheet(() => write({ ...p, kind: notesInSpanFor(p) ? v.summary.kind : "facts", ownWords: v.summary.ownWords }, false)); };
  const notesInSpanFor = (p: DaysPick) => {
    const days = list?.choices.days || [];
    const inIt = p.spanKind === "trip" ? days : p.spanKind === "city" ? days.filter((d) => d.city === p.spanCity) : days.filter((d) => d.date >= (p.spanFrom || "") && d.date <= (p.spanTo || p.spanFrom || ""));
    return inIt.reduce((n, d) => n + d.notes, 0);
  };
  const pickKind = (k: Kind, own?: string) => { setSheet(null); if (!spanNow) return; afterSheet(() => write({ ...spanNow, kind: k, ...(own ? { ownWords: own } : {}) }, false)); };

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28" ref={top}>
      {/* (the top bar stays, as Photos has it) */}
      <div className="sticky top-0 z-30 bg-[#faf8f5]/95 backdrop-blur-sm px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="max-w-xl mx-auto flex items-center justify-between min-h-[48px]">
          <button type="button" onClick={back} className="min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>
          {shown && <button type="button" onClick={send} aria-label={W.send} data-summary-send-top className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#514636]"><SendGlyph size={22} /></button>}
        </div>
      </div>
      <main className="max-w-xl mx-auto px-4" data-summary-reading>
        {viewState === "loading" && <p className="text-[15px] mt-3" style={{ color: QUIET }} aria-live="polite">Opening your summary…</p>}
        {viewState === "gone" && (
          <>
            <p className="text-[16px] mt-3" style={{ color: INK }}>That summary isn't here any more.</p>
            <button type="button" onClick={() => navigate("/summaries", { replace: true })} className="mt-2 min-h-[44px] text-[16px] underline underline-offset-2" style={{ color: "#514636" }}>{W.title} ›</button>
          </>
        )}
        {viewState === "unreachable" && !v && <p className="text-[15px] mt-3" style={{ color: QUIET }} role="status">{W.offline.split(".")[0]}. Wander will try again when you have a signal.</p>}
        {v && (
          <>
            {!latest && shown && (
              <p data-summary-earlier-line className="mt-1 mb-2 text-[14px] rounded-lg bg-white border border-[#e0d8cc] px-3 py-2" style={{ color: INK }}>
                This is how it read {whenWords(shown.at)}.{" "}
                <button type="button" onClick={() => setVersion(null)} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>{W.backToNow}</button>
              </p>
            )}
            <h1 className="text-[28px] font-light leading-tight mt-1" style={{ color: INK }}>{v.summary.title}</h1>
            <p className="text-[14px] mt-1" style={{ color: QUIET }}>{shown ? fromLine(v) : v.summary.dates}</p>

            {/* (B: never a still screen without words) */}
            {topWait && <p data-summary-wait role="status" aria-live="polite" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{topWait}</p>}
            {topWait && offline && <p data-summary-offline role="status" className="mt-1 text-[14px] leading-snug text-[#8a3a1a]">{W.offlineWriting}</p>}
            {stoppedNow && !wait && (
              <button type="button" data-summary-rest onClick={() => act(() => writeRest(v.summary.id), "top")} className="mt-3 min-h-[44px] text-left text-[15px] underline underline-offset-2" style={{ color: "#514636" }}>{W.stopped}</button>
            )}
            {notice && !wait && !askedHere && <p data-summary-notice role="status" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{notice}</p>}
            {ceilingDay && !notice && <p data-summary-notice role="status" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{W.ceiling}</p>}
            {latest && v.changed.changed && !wait && (
              <p data-summary-changed className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>Your notes or photos have changed since this was written.{" "}
                <button type="button" onClick={() => act(() => writeIn(v.summary.id), "top")} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>Write it again ›</button></p>
            )}
            {added && !wait && (
              <p data-summary-added className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{added}{" "}
                <button type="button" onClick={() => act(() => writeIn(v.summary.id), "top")} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>Write them in ›</button></p>
            )}
            {saidAt("top")}

            {leftOut.length > 0 && (
              <div className="mt-3">
                <button type="button" data-summary-left-toggle onClick={() => setLeftOpen((o) => !o)} aria-expanded={leftOpen} className="min-h-[40px] text-[15px] underline underline-offset-2 decoration-[#c8bba8]" style={{ color: QUIET }}>
                  {leftOutWords(leftOut.length)}
                </button>
                {leftOpen && (
                  <div data-summary-left className="mt-1 mb-2 rounded-xl bg-white border border-[#e0d8cc] px-3 py-3">
                    {([["logistics", W.leftDetails], ["scout", W.leftScout]] as const).map(([why, head]) => {
                      const ns = leftNotes(why);
                      if (!ns.length) return null;
                      return (
                        <div key={why} className="mb-3 last:mb-1">
                          <h3 className="text-[14px] font-medium" style={{ color: INK }}>{head}</h3>
                          {ns.map((n) => (
                            <div key={n.id} className="mt-2">
                              <p className="text-[12px]" style={{ color: QUIET }}>{new Date(`${n.day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}, {n.written}</p>
                              <p className="text-[15px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]" style={{ color: INK }}>{n.words}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                    {latest && (
                      <button type="button" data-summary-write-in-all disabled={!!wait || askedHere} onClick={() => act(() => writeEverything(v.summary.id), "top").then((ok) => ok && setLeftOpen(false))}
                        className="mt-1 w-full min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px] font-medium disabled:opacity-40" style={{ color: INK }}>{W.writeAgainIn}</button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* (two quiet buttons: the days, and the kind; each opens the same choices as the first screen) */}
            <div className="flex gap-2 mt-4">
              <button type="button" data-summary-days-button disabled={!list} onClick={() => setSheet("days")} className="min-w-0 flex-1 min-h-[40px] px-3 rounded-full border border-[#d6ccbd] bg-white/60 text-[14px] truncate disabled:opacity-50" style={{ color: INK }}>{v.summary.span} ⌄</button>
              <button type="button" data-summary-kind-button disabled={!list} onClick={() => setSheet("kind")} className="min-w-0 flex-1 min-h-[40px] px-3 rounded-full border border-[#d6ccbd] bg-white/60 text-[14px] truncate disabled:opacity-50" style={{ color: INK }}>{kindButton(v.summary.kind)} ⌄</button>
            </div>
            {saidAt("days")}
            {/* (whose words are whose: a theme's heading is Scout's, though it is printed dark; fix Q) */}
            {themed && <p data-summary-headings className="text-[13px] mt-4" style={{ color: QUIET }}>{W.headingsScout}</p>}
            {hasScoutWords(v) && <p data-summary-legend className={`text-[13px] ${themed ? "mt-1" : "mt-4"}`} style={{ color: QUIET }}>{W.legend}</p>}

            <div className="mt-2" data-summary-sections>
              {(shown?.sections || []).map((s) => (
                <SectionView key={`${shown!.number}:${s.key}`} s={s} notes={noteMap} photos={photoMap} canEdit={!wait && !askedHere}
                  onOpenPhoto={(pid) => setViewing(pid)}
                  onSave={async (text) => {
                    try { await editSection(v.summary.id, shown!.number, s.key, text); setVersion(null); setKick((k) => k + 1); return null; }
                    catch (e: any) { return e?.status === 400 && e?.body?.error ? e.body.error : failWords(e); }
                  }} />
              ))}
            </div>

            {(shown || v.notice || v.writing) && (
              <div className="mt-8 border-t border-[#e8e1d6] pt-6">
                <label htmlFor="summary-ask" className="block text-[15px] font-medium" style={{ color: INK }}>{W.askBox}</label>
                {boxWaits ? (
                  <div data-summary-ask-wait role="status" aria-live="polite" className="mt-2 min-h-[64px] rounded-xl bg-white border border-[#e0d8cc] px-3 py-3">
                    <p className="text-[15px] leading-snug" style={{ color: INK }}><Rewriting /></p>
                    {offline && <p data-summary-offline role="status" className="mt-2 text-[14px] leading-snug text-[#8a3a1a]">{W.offlineWriting}</p>}
                  </div>
                ) : (
                  <form className="mt-2 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void sendAsk(); }}>
                    <textarea id="summary-ask" data-summary-ask value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={W.askPlaceholder} rows={2} maxLength={500}
                      className="min-w-0 flex-1 rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[16px] leading-snug placeholder:text-[#9c8e7a]" style={{ color: INK }} />
                    <button type="submit" aria-label="Send to Scout" disabled={!ask.trim() || !!wait} data-summary-ask-send
                      className="shrink-0 w-[44px] h-[44px] rounded-full bg-[#514636] text-white flex items-center justify-center transition-transform active:scale-90 active:bg-[#2e271f] disabled:opacity-35">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>
                    </button>
                  </form>
                )}
                {saidAt("ask")}
              </div>
            )}

            {v.versions.length > 1 && (
              <div className="mt-6">
                <button type="button" data-summary-versions-toggle onClick={() => setVersionsOpen((o) => !o)} aria-expanded={versionsOpen} className="min-h-[44px] text-[15px] underline underline-offset-2 decoration-[#c8bba8]" style={{ color: QUIET }}>{W.earlier}</button>
                {versionsOpen && (
                  <div data-summary-versions className="mt-1">
                    {[...v.versions].reverse().map((x) => (
                      <button key={x.number} type="button" onClick={() => { setVersion(x.number === v.versions[v.versions.length - 1].number ? null : x.number); setVersionsOpen(false); top.current?.scrollIntoView(); window.scrollTo(0, 0); }}
                        className="w-full min-h-[44px] text-left text-[15px] border-t border-[#e8e1d6] first:border-t-0" style={{ color: shown?.number === x.number ? QUIET : INK }}>
                        {whenWords(x.at)} · {x.how}{shown?.number === x.number ? ` · ${W.openNow}` : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {shown && (
              <div className="mt-8">
                <button type="button" data-summary-send onClick={send} className="w-full min-h-[50px] rounded-xl bg-[#514636] text-white text-[16px] font-medium flex items-center justify-center gap-2">
                  <SendGlyph size={20} /> {W.send}
                </button>
                <p className="text-[13px] mt-2 text-center" style={{ color: QUIET }}>{said?.at === "send" && said.t === W.copied ? W.copied : W.sendUnder}</p>
                {saidAt("send")}
              </div>
            )}

            {v.others.length > 0 && (
              <div className="mt-10" data-summary-others>
                <h2 className="text-[15px] font-medium mb-1" style={{ color: INK }}>{W.others}</h2>
                {v.others.map((o) => (
                  <div key={o.id} className="border-t border-[#e8e1d6] py-1">
                    {removing === o.id ? (
                      <div className="py-2">
                        <p className="text-[15px]" style={{ color: INK }}>{W.removeAsk}</p>
                        <div className="flex gap-2 mt-2">
                          <button type="button" onClick={() => setRemoving(null)} className="flex-1 min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px]" style={{ color: INK }}>{W.dontRemove}</button>
                          <button type="button" data-summary-remove-yes onClick={() => act(() => removeSummary(o.id), "others").then(() => setRemoving(null))} className="flex-1 min-h-[44px] rounded-xl bg-[#8a3a1a] text-white text-[15px] font-medium">{W.remove}</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => navigate(`/summaries/${o.id}`)} className="min-w-0 flex-1 min-h-[44px] text-left text-[15px]" style={{ color: INK }}>
                          {o.title} · {o.kindWords} <span style={{ color: QUIET }}>· written {whenWords(o.at)}</span>
                        </button>
                        <button type="button" onClick={() => setRemoving(o.id)} className="shrink-0 min-h-[44px] px-1 text-[14px]" style={{ color: QUIET }}>{W.remove}</button>
                      </div>
                    )}
                  </div>
                ))}
                {saidAt("others")}
              </div>
            )}
          </>
        )}
      </main>

      {sheet === "days" && list && spanNow && <DaysSheet choices={list.choices} now={spanNow} onPick={pickDays} onClose={() => setSheet(null)} />}
      {sheet === "kind" && v && <KindSheet now={{ kind: v.summary.kind, ownWords: v.summary.ownWords }} notes={notesInSpan} onPick={pickKind} onClose={() => setSheet(null)} />}
      {viewing && photoOrder.length > 0 && (
        <PhotoViewer photos={photoOrder} start={Math.max(0, photoOrder.findIndex((p) => p.id === viewing))} onClose={closeViewer} />
      )}
    </div>
  );
}
