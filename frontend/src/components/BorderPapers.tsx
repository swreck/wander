/**
 * Papers for immigration (Ken, Dec 12 2026: "can we somehow link to the immigration documents in a way that can actually
 * be used at immigration?"; on his yes: "think through the actual experience and use case of the person arriving and the
 * timing of needing certain documents… including showing the QR code in case they scan that at immigration").
 *
 * The person's day, as built for:
 *  - Days before, at home or at the hotel, with signal: Home says which border is next and asks for its papers ("Keep a
 *    paper for Vietnam"). Each is kept Just me, and the phone keeps its own copy (lib/borderCopy.ts).
 *  - On the plane, phone in airplane mode: the same line opens them, from the phone's copy.
 *  - From two hours before landing to three hours after: they lead Home, each with "Full page" and, when Wander found one
 *    on it, "QR code": the code alone, large, on white, the screen kept awake while it shows.
 *  - At the desk, in front of an officer (Ken, Dec 13 2026: "Please actually think about the use case about the arrival at
 *    a desk in front of a person who's going to ask certain questions… make sure that all of the information is available
 *    at a tap"): "Full page" is the whole paper, every page of a PDF ("I need the entire letter"); "Numbers and words" is
 *    each number set apart with Copy, and every word on it; "If the officer asks" answers from the plan.
 *  - One letter can cover two people ("a single pre-arrival document covers Larisa and me"): the paper says who it names,
 *    and its keeper can put it in their partner's Wander with one tap.
 * Where: Home's today card (TripGlance), and the landing day's page (DayPage).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import PictureViewer from "./PictureViewer";
import useBackToClose from "../hooks/useBackToClose";
import PaperEdit, { type Edited } from "./PaperEdit";
import CopyButton from "./CopyButton";
import { papersBorders, borderNow, landingWindow, borderDay, deskAnswers, deskRowWords, inLandingWindow, type Border, type BorderPhase, type DeskAnswer } from "../lib/borders";
import { savedBorderCopies, saveBorderCopies, copyAddress, pagePart, type BorderCopy } from "../lib/borderCopy";
import { borderPapersOf, keepPaperFile, setPaperBorder, sharePaper, editPaper, paperOriginal, namesInWords } from "../lib/papers";
import { pastedFile } from "../lib/pastePicture";
import { guideData, savedGuideData, type TripGuideData } from "../lib/guideData";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { VaultPaperDialog, type VaultPaperRef } from "./VaultPaper";

const CHANGED = "wander:papers-changed";
const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z]/g, "") === b.toLowerCase().replace(/[^a-z]/g, "");

/** A paper of mine whose numbers Scout is still reading: kept in the last five minutes, or asked for again in the last two */
const askedAt = new Map<string, number>();
const beingRead = (c: BorderCopy) => c.mine && !c.desk && (Date.now() - Date.parse(c.version) < 5 * 60_000 || Date.now() - (askedAt.get(c.id) || 0) < 2 * 60_000);
const partnerKey = (tripId: string) => `wander:paper-partner:${tripId}`;

/** This person's papers for a country ("*": every country's): the phone's copy at once, then brought up to date when
 *  there's signal. `partner`: who shares papers with them ("Larisa" for Ken), remembered for when there's no signal. */
export function useBorderCopies(tripId: string, country: string | null) {
  const [all, setAll] = useState<BorderCopy[] | null>(null);
  const [partner, setPartner] = useState<string | null>(() => { try { return localStorage.getItem(partnerKey(tripId)) || null; } catch { return null; } });
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && navigator.onLine === false);
  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (!country) return;
    const saved = await savedBorderCopies(tripId);
    setAll((a) => a ?? saved);
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      const r = await borderPapersOf(tripId);
      setOffline(false);
      setPartner(r.sharedWith || null);
      try { if (r.sharedWith) localStorage.setItem(partnerKey(tripId), r.sharedWith); else localStorage.removeItem(partnerKey(tripId)); } catch { /* asked again next time */ }
      setAll(await saveBorderCopies(tripId, r.papers));
    } catch {
      // (no signal: what the phone saved stays)
      setOffline(true);
      setAll(await savedBorderCopies(tripId));
    } finally { busy.current = false; setSaving(false); }
  }, [tripId, country]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const again = () => { void refresh(); };
    window.addEventListener(CHANGED, again);
    window.addEventListener("online", again);
    return () => { window.removeEventListener(CHANGED, again); window.removeEventListener("online", again); };
  }, [refresh]);
  // (a paper just kept: its numbers arrive within a minute, so the list looks again by itself until they do)
  useEffect(() => {
    if (!all || !all.some(beingRead)) return;
    const t = setTimeout(() => { void refresh(); }, 15_000);
    return () => clearTimeout(t);
  }, [all, refresh]);
  // (a picture of the passport's main page is for every border, whichever it was kept under)
  const mine = useMemo(() => (all && country ? (country === "*" ? all : all.filter((c) => same(c.border, country) || c.desk?.kind === "passport")) : null), [all, country]);
  return { copies: mine, saving, offline, partner };
}

/**
 * The person's own passport and visas from the vault, beside the papers kept for a border (Ken, Dec 13 2026: "the Visa,
 * pre-immigration documents, and passport and any other appropriate document… should all be easy to get to from each
 * other"). Only what each is (its kind, its label) is read here and kept on the phone, so the line shows with no signal;
 * the details open behind Face ID or the vault's PIN (VaultPaperDialog), which needs signal.
 */
const VAULT_AT_BORDER = ["passport", "visa"];
const vaultKey = (tripId: string) => `wander:vault-kinds:${tripId}`;
function useMyVaultPapers(tripId: string, on: boolean): VaultPaperRef[] {
  const [refs, setRefs] = useState<VaultPaperRef[]>(() => {
    try { return JSON.parse(localStorage.getItem(vaultKey(tripId)) || "[]"); } catch { return []; }
  });
  useEffect(() => {
    if (!on) return;
    let live = true;
    api.get<{ documents?: { id: string; type: string; label?: string | null }[] }>(`/traveler-documents/trip/${tripId}`)
      .then((p) => {
        if (!live) return;
        const mine = (p?.documents || []).filter((d) => VAULT_AT_BORDER.includes(d.type))
          .map((d) => ({ id: d.id, type: d.type, ...(d.label ? { label: d.label } : {}) }))
          .sort((a, b) => VAULT_AT_BORDER.indexOf(a.type) - VAULT_AT_BORDER.indexOf(b.type));
        setRefs(mine);
        try { localStorage.setItem(vaultKey(tripId), JSON.stringify(mine)); } catch { /* the line waits for signal */ }
      })
      .catch(() => { /* no signal: what the phone knew stays */ });
    return () => { live = false; };
  }, [tripId, on]);
  return refs;
}

/** "Your passport": its line in the list, opened above it behind Face ID */
function VaultLine({ tripId, paper, all, offline, big }: { tripId: string; paper: VaultPaperRef; all: VaultPaperRef[]; offline: boolean; big?: boolean }) {
  const [open, setOpen] = useState(false);
  const twin = all.filter((q) => q.type === paper.type).length > 1;
  const title = `Your ${paper.type === "visa" ? "visa" : "passport"}${(twin || paper.type === "visa") && paper.label ? ` · ${paper.label}` : ""}`;
  return (
    <li className={`flex gap-3 ${big ? "py-2" : "py-1.5"}`} data-border-vault={paper.type}>
      <button onClick={() => setOpen(true)} aria-label={`Show ${title.toLowerCase()}`}
        className={`shrink-0 ${big ? "w-16 h-[84px]" : "w-12 h-16"} rounded-lg border border-[#e0d8cc] bg-[#f0ebe3] flex items-center justify-center text-xl`}>
        🔐
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-[#3a3128] [overflow-wrap:anywhere]">{title}</p>
        <p className="text-xs text-[#6b5d4a]">{offline ? "Face ID opens it once there's signal." : "Face ID opens it. It needs signal."}</p>
        <button onClick={() => setOpen(true)} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2">Show it</button>
      </div>
      {/* (above the list, which is z-90) */}
      {open && <VaultPaperDialog tripId={tripId} paper={paper} onClose={() => setOpen(false)} z={92} />}
    </li>
  );
}

/** Small copies to show in a list: addresses on the phone, let go when the list goes */
function useThumbs(tripId: string, copies: BorderCopy[] | null) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = (copies || []).filter((c) => c.thumb).map((c) => `${c.id}@${c.version}`).join(",");
  useEffect(() => {
    let gone = false;
    const made: string[] = [];
    void (async () => {
      const next: Record<string, string> = {};
      for (const c of copies || []) {
        if (!c.thumb) continue;
        const u = await copyAddress(tripId, c.id, "thumb");
        if (u) { made.push(u); next[c.id] = u; }
      }
      if (!gone) setUrls(next);
    })();
    return () => { gone = true; made.forEach((u) => URL.revokeObjectURL(u)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, key]);
  return urls;
}

/** What's open full screen: the paper (each page of a PDF), or its QR code */
type Showing = { copy: BorderCopy; what: "paper" | "qr"; url: string; pdfFile?: boolean; pages?: string[] } | null;

function useShowing(tripId: string) {
  const [showing, setShowing] = useState<Showing>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const show = async (copy: BorderCopy, what: "paper" | "qr") => {
    setMissing(null);
    if (what === "paper" && copy.pdf && (copy.pages || 0) > 1) {
      const pages = (await Promise.all(Array.from({ length: copy.pages! }, (_, i) => copyAddress(tripId, copy.id, pagePart(i + 1))))).filter((u): u is string => !!u);
      if (pages.length > 1) { setShowing({ copy, what, url: pages[0], pages }); return; }
    }
    const part = what === "qr" ? "qr" : copy.pdf && copy.page ? "page" : "file";
    const url = await copyAddress(tripId, copy.id, part);
    if (!url) { setMissing(copy.id); return; }
    setShowing({ copy, what, url, pdfFile: part === "file" && copy.pdf });
  };
  const close = () => setShowing((s) => { if (s) URL.revokeObjectURL(s.url); return null; });
  return { showing, show, close, missing };
}

/** The QR code alone, large on white, the screen kept awake while it shows */
function QrView({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  useBackToClose(true, onClose);
  useEffect(() => {
    let lock: { release?: () => Promise<void> } | null = null;
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen")
      .then((l) => { lock = l; }).catch(() => { /* the phone may dim as usual */ });
    return () => { lock?.release?.().catch(() => { /* already let go */ }); };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-[95] bg-white flex flex-col" role="dialog" aria-modal="true" aria-label={`QR code from ${title}`}>
      <div className="flex items-center justify-between gap-2 px-3" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <p className="min-w-0 pl-1 text-[15px] font-medium text-[#3a3128] truncate">{title}</p>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#3a3128]">Done</button>
      </div>
      <div className="flex-1 flex items-center justify-center px-4">
        <img src={src} alt={`The QR code on ${title}`} className="w-full h-auto" style={{ maxWidth: "min(92vw, 68vh)", imageRendering: "pixelated" }} />
      </div>
      <p className="text-center text-[14px] text-[#6b5d4a] px-6" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)" }}>
        If the scanner can't read it, turn the screen's brightness up.
      </p>
    </div>,
    document.body,
  );
}

/** A PDF's pages, one under the other; a tap on one opens it to zoom */
function PagesView({ pages, copy, onClose }: { pages: string[]; copy: BorderCopy; onClose: () => void }) {
  useBackToClose(true, onClose);
  const [zoom, setZoom] = useState<number | null>(null);
  const of = Math.max(copy.pagesOf || 0, pages.length);
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#2a2520] flex flex-col" role="dialog" aria-modal="true" aria-label={copy.title} data-paper-pages={pages.length}>
      <div className="flex items-center justify-between gap-2 px-3" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <p className="min-w-0 pl-1 text-[15px] font-medium text-white truncate">{copy.title}</p>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-white">Done</button>
      </div>
      <div className="flex-1 overflow-y-auto px-2" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 24px)" }}>
        <p className="px-1 text-[13px] text-white/70">{of > pages.length ? `The first ${pages.length} of its ${of} pages. ` : `${pages.length} pages. `}Tap a page to zoom in.</p>
        {pages.map((u, i) => (
          <button key={i} onClick={() => setZoom(i)} className="block w-full mt-3 text-left" aria-label={`Page ${i + 1} of ${of}, larger`}>
            <span className="block px-1 pb-1 text-[13px] text-white/75">Page {i + 1} of {of}</span>
            <img src={u} alt={`Page ${i + 1} of ${copy.title}`} className="block w-full h-auto rounded bg-white" />
          </button>
        ))}
      </div>
      {zoom !== null && <PictureViewer src={pages[zoom]} alt={`Page ${zoom + 1} of ${copy.title}`} title={`Page ${zoom + 1} of ${of} · ${copy.title}`} onClose={() => setZoom(null)} />}
    </div>,
    document.body,
  );
}

/**
 * "Numbers and words": what Scout read on a paper, for the desk and the forms. Each number set apart with Copy; a way back
 * to the paper itself to check one against; every word on it. Read from the phone's copy, so it opens with no signal.
 */
function DeskView({ c, onFull, onClose }: { c: BorderCopy; onFull: () => void; onClose: () => void }) {
  useBackToClose(true, onClose);
  const d = c.desk;
  const people = d?.people || [];
  const selectable = { userSelect: "text", WebkitUserSelect: "text" } as const;
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#faf8f5] flex flex-col" role="dialog" aria-modal="true" aria-label={`Numbers and words on ${c.title}`} data-desk-view>
      <div className="flex items-center justify-between gap-2 px-4 border-b border-[#e0d8cc]" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <h2 className="min-w-0 text-[17px] font-semibold text-[#3a3128] truncate">{c.title}</h2>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#3a3128]">Done</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 32px)" }}>
        {!d ? <p role="status" className="mt-4 text-[15px] text-[#514636]">Scout is reading its numbers and words. They show here within a minute.</p> : (
          <>
            {people.length > 1 && <p className="mt-3 text-[15px] text-[#3a3128]" data-desk-people>It covers {people.length} travelers: {namesInWords(people)}.</p>}
            <h3 className="mt-4 text-xs uppercase tracking-wide text-[#6b5d4a]">Numbers to copy</h3>
            {d.fields.length === 0 ? <p className="mt-1 text-[15px] text-[#514636]">Scout found no numbers on it.</p> : (
              <dl className="divide-y divide-[#e0d8cc]">
                {d.fields.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 py-1.5" data-desk-field>
                    <div className="min-w-0 flex-1">
                      <dt className="text-xs text-[#6b5d4a]">{f.label}</dt>
                      <dd className="text-[17px] text-[#3a3128] [overflow-wrap:anywhere]" style={selectable}>{f.value}</dd>
                    </div>
                    <CopyButton text={f.value} what={f.label.toLowerCase()} />
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-2 text-[13px] text-[#6b5d4a]">Scout read these from the paper. Check a number against the paper before you type it into a form.</p>
            <button onClick={onFull} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2">Full page</button>
            {d.text && (
              <>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">Every word on it</h3>
                  <CopyButton text={d.text} what="every word on it" label="Copy all" />
                </div>
                {c.pdf && (d.pages || 1) > (c.pages || 1) && <p className="text-[13px] text-[#6b5d4a]">These are the words of all {d.pages} pages.</p>}
                <p className="mt-1 text-[15px] leading-relaxed text-[#3a3128] whitespace-pre-wrap [overflow-wrap:anywhere]" style={selectable} data-desk-text>{d.text}</p>
              </>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Which paper's numbers and words are open: by its id, so they fill in when Scout finishes reading */
function useDesk(copies: BorderCopy[] | null) {
  const [id, setId] = useState<string | null>(null);
  const desk = id ? copies?.find((c) => c.id === id) ?? null : null;
  return { desk, openDesk: (c: BorderCopy) => setId(c.id), closeDesk: () => setId(null) };
}

/** What an officer may ask, answered from the plan: where they stay, the flight they came on, when they leave */
function OfficerCard({ answers }: { answers: DeskAnswer[] }) {
  if (answers.length === 0) return null;
  return (
    <section id="officer-asks" data-officer-asks className="mt-4 rounded-xl bg-white border border-[#e0d8cc] px-3 py-2" aria-label="If the officer asks">
      <h3 className="text-[15px] font-semibold text-[#3a3128]">If the officer asks</h3>
      <dl className="divide-y divide-[#e0d8cc]">
        {answers.map((a) => (
          <div key={a.ask} className="flex items-center gap-3 py-1.5">
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-[#6b5d4a]">{a.ask}</dt>
              {/* (the hotel's name on its own line and the address under it, each starting its own line, Batch 232m-8) */}
              {(a.lines || [a.words]).map((w) => <dd key={w} className="text-[15px] text-[#3a3128] [overflow-wrap:anywhere]" style={{ userSelect: "text", WebkitUserSelect: "text" }}>{w}</dd>)}
              {a.more && <dd className="text-[13px] text-[#514636]">{a.more}</dd>}
            </div>
            {/* (the button says what it copies: "Copy address" copies the address alone; it had read "Copy" and copied the
                name and address as one, Batch 232m-8) */}
            {a.copy && <CopyButton text={a.copy} what={a.copyLabel ? a.copyLabel.replace(/^Copy /, "") : a.ask.toLowerCase()} {...(a.copyLabel ? { label: a.copyLabel } : {})} />}
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-[#6b5d4a]">From the plan in Wander.</p>
    </section>
  );
}

function ShowFull({ s, onClose }: { s: NonNullable<Showing>; onClose: () => void }) {
  if (s.what === "qr") return <QrView src={s.url} title={s.copy.title} onClose={onClose} />;
  if (s.pages) return <PagesView pages={s.pages} copy={s.copy} onClose={onClose} />;
  return createPortal(<PictureViewer src={s.url} alt={s.copy.title} title={s.copy.title} pdf={s.pdfFile} onClose={onClose} />, document.body);
}

/** One paper: its picture, what it is, and the ways to show it. In the list (`big`), its keeper's own choices too. */
function PaperLine({ c, thumb, onShow, onDesk, onFit, big, missing, canTakeOff, partner, offline, where }: {
  c: BorderCopy; thumb?: string; onShow: (c: BorderCopy, what: "paper" | "qr") => void; onDesk: (c: BorderCopy) => void; onFit?: (c: BorderCopy) => void;
  big?: boolean; missing?: boolean; canTakeOff?: boolean; partner?: string | null; offline?: boolean; where?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  // (Ken, Dec 13 2026, on his own list of papers: "It starts clean, but it seems to get quite messy and wordy in my
  // version. I want you to always focus on the use case of when one needs documents and make sure that what is visible
  // is clear and convenient (ie, obvious UI and few keystrokes) when needed". In sight: the paper and its numbers.
  // Behind More: what's done to a paper once, if ever.)
  const [more, setMore] = useState(false);
  const people = c.desk?.people || [];
  const reading = c.mine && !c.desk && beingRead(c);
  const kind = c.desk?.kind;
  // (a visa or a passport is one person's: offered to a partner never, taken back always)
  const canShare = !!partner && (c.share !== "me" || (kind !== "visa" && kind !== "passport"));
  const canRead = c.mine && !c.desk && !reading;
  const hasMore = !!big && c.mine && !offline && (canShare || (!c.pdf && !!onFit) || !!canTakeOff || canRead);
  const link = "min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2";
  const quiet = "min-h-[44px] text-sm text-[#6b5d4a] underline underline-offset-2 disabled:opacity-50";
  const share = async (to: "pair" | "me") => {
    setBusy(true);
    try { await sharePaper(c.id, to); window.dispatchEvent(new Event(CHANGED)); } catch { /* it stays as it was */ } finally { setBusy(false); }
  };
  return (
    <li className={`flex gap-3 ${big ? "py-2" : "py-1.5"}`} data-border-paper={c.id}>
      <button onClick={() => onShow(c, "paper")} aria-label={`Show ${c.title}`}
        className={`shrink-0 ${big ? "w-16 h-[84px]" : "w-12 h-16"} rounded-lg overflow-hidden border border-[#e0d8cc] bg-[#f0ebe3] flex items-center justify-center`}>
        {thumb ? <img src={thumb} alt="" className="w-full h-full object-cover" /> : <span className="text-[11px] font-medium text-[#6b5d4a]">{c.pdf ? "PDF" : "Photo"}</span>}
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-[#3a3128] [overflow-wrap:anywhere]">{c.title}</p>
        {!c.mine && <p className="text-xs text-[#6b5d4a]">Kept by {c.authorName}</p>}
        {where && kind !== "passport" && c.border && <p className="text-xs text-[#6b5d4a]">For immigration in {c.border}</p>}
        {big && people.length > 1 && <p className="text-sm text-[#514636]">It covers {people.length} travelers: {namesInWords(people)}.</p>}
        {/* (two visas on one list carry the same title: each says whose it is, as the visa prints the name) */}
        {big && kind === "visa" && people.length === 1 && <p className="text-sm text-[#514636]" data-paper-holder>{people[0]}</p>}
        <div className="flex flex-wrap gap-x-5">
          <button onClick={() => onShow(c, "paper")} className={link}>Full page</button>
          {c.qr && <button onClick={() => onShow(c, "qr")} className={link}>QR code</button>}
          {(c.desk || reading) && <button onClick={() => onDesk(c)} className={link}>Numbers and words</button>}
          {hasMore && !asking && <button onClick={() => setMore((m) => !m)} aria-expanded={more} className={quiet}>{more ? "Less" : "More"}</button>}
        </div>
        {big && reading && <p role="status" className="text-sm text-[#6b5d4a]">Scout is reading its numbers…</p>}
        {missing && <p role="status" className="text-sm text-[#8a3a1a]">This one isn't saved on this phone yet. Open Wander once with signal.</p>}
        {/* (a photo of a printed page whose code is small: Wander finds none, and a person who expected one would learn it
            only at the desk. The fresh walk of Dec 13. In the list only, never in the box that leads at the landing) */}
        {/* (said of an arrival confirmation only: a passport or a visa has no code to miss) */}
        {big && !missing && !c.pdf && !c.qr && kind === "arrival" && <p className="text-sm text-[#6b5d4a]">No QR code found on this photo. If the paper has one, a screenshot of it from the website shows it sharper.</p>}
        {big && c.mine && partner && c.share !== "me" && <p className="text-sm text-[#514636]" data-shared-with>Also in {partner}'s Wander.</p>}
        {hasMore && more && !asking && (
          <div className="flex flex-wrap gap-x-5" data-paper-more>
            {/* (a paper kept before Wander read numbers, or one whose reading failed: asked for again, by its keeper) */}
            {canRead && (
              <button disabled={busy} className={quiet}
                onClick={async () => { setBusy(true); askedAt.set(c.id, Date.now()); try { await setPaperBorder(c.id, c.border); } catch { askedAt.delete(c.id); } finally { setBusy(false); window.dispatchEvent(new Event(CHANGED)); } }}>
                Read its numbers
              </button>
            )}
            {/* (one letter for two people: the keeper puts it in their partner's Wander, and takes it back) */}
            {canShare && (c.share === "me"
              ? <button disabled={busy} onClick={() => void share("pair")} className={quiet}>Put it in {partner}'s Wander too</button>
              : <button disabled={busy} onClick={() => void share("me")} className={quiet}>Keep it to yourself</button>)}
            {!c.pdf && onFit && <button onClick={() => onFit(c)} className={quiet}>Fit or turn it</button>}
            {/* ("Not for immigration" read as Wander's verdict on the paper, in grey beside a paper with no code: the fresh
                walk of Dec 13. It is an action, worded as one and drawn like its neighbors) */}
            {canTakeOff && <button onClick={() => setAsking(true)} className={quiet}>Take off the list</button>}
          </div>
        )}
        {asking && (
          <div>
            <p className="text-sm text-[#3a3128]">Take it off this list? It stays in Notes, with your papers.</p>
            <div className="flex gap-2">
              <button disabled={busy} onClick={async () => { setBusy(true); try { await setPaperBorder(c.id, null); window.dispatchEvent(new Event(CHANGED)); } catch { setBusy(false); } }}
                className="min-h-[44px] px-3 text-sm text-[#8a3a1a] disabled:opacity-50">Take it off</button>
              <button onClick={() => setAsking(false)} className="min-h-[44px] px-3 text-sm text-[#514636]">Keep it here</button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

/** A photo already kept, fitted again: turned or cropped; the first photo can be put back. `editor` is drawn by the caller. */
function useFitKept(tripId: string) {
  const [fitting, setFitting] = useState<{ c: BorderCopy; src: string } | null>(null);
  const fit = async (c: BorderCopy) => { const src = await copyAddress(tripId, c.id, "file"); if (src) setFitting({ c, src }); };
  const fitted = async (e: Edited) => { if (!fitting) return; await editPaper(fitting.c.id, e); setFitting(null); window.dispatchEvent(new Event(CHANGED)); };
  const firstPhoto = async () => { if (!fitting) return; await paperOriginal(fitting.c.id); setFitting(null); window.dispatchEvent(new Event(CHANGED)); };
  const editor = fitting && createPortal(<PaperEdit src={fitting.src} mode="kept" onKeep={fitted} onCancel={() => setFitting(null)} onOriginal={fitting.c.edited ? firstPhoto : undefined} />, document.body);
  return { fit, editor };
}

/** "Add a photo or PDF": a photo, a screenshot or a PDF, kept for that border, Just me.
 *  (Ken, Dec 13 2026, with four papers on his Vietnam list and the letter's two pages still to add: "There is no place to
 *  take a full picture of the pre-arrival document yet" · "they should've been able to be placed by me within wander". The
 *  button read "Keep a paper for Vietnam", beige, under the last row, off the bottom of his screen. Now it names the act,
 *  dark, at the top of the list.) */
function KeepForBorder({ tripId, country, onKept, more }: { tripId: string; country: string; onKept?: (id: string) => void; more?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ kind: "reading" | "kept" | "error"; text: string } | null>(null);
  // (a photo is fitted first: turned, cropped to its corners, or used as it is — Ken, Dec 13 2026: "When I add a document
  // anywhere in the application, I need to be able to rotate and crop it at minimum"; a PDF is kept as it is)
  const [fitting, setFitting] = useState<{ file: File; url: string } | null>(null);
  const endFitting = () => setFitting((f) => { if (f) URL.revokeObjectURL(f.url); return null; });
  const chosen = (file: File) => {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) { void keep(file); return; }
    setFitting({ file, url: URL.createObjectURL(file) });
  };
  const paste = async () => {
    setStatus(null);
    const f = await pastedFile();
    if (f instanceof File) chosen(f); else setStatus({ kind: "error", text: f.error });
  };
  const keep = async (file: File, fitted?: Edited) => {
    endFitting();
    setStatus({ kind: "reading", text: "Reading it…" });
    const r = await keepPaperFile(tripId, file, fitted, country);
    if ("error" in r) { setStatus({ kind: "error", text: r.error }); return; }
    setStatus({ kind: "kept", text: `Saved “${r.paper.title}” for immigration in ${country}. Only you see it.` });
    window.dispatchEvent(new Event(CHANGED));
    onKept?.(r.paper.id);
  };
  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => input.current?.click()} disabled={status?.kind === "reading"}
          className="min-h-[44px] px-4 rounded-xl text-[15px] disabled:opacity-60 bg-[#3a3128] text-white font-medium" data-add-paper>
          {status?.kind === "reading" ? "Reading it…" : more ? "Add another photo or PDF" : "Add a photo or PDF"}
        </button>
        {status?.kind !== "reading" && <button onClick={() => void paste()} className="min-h-[44px] px-4 rounded-xl text-[15px] bg-[#f0ebe3] text-[#514636]">Paste a picture</button>}
      </div>
      {/* (an iPhone offers Take Photo, Photo Library and Choose File from this: a screenshot of a QR code, an e-visa PDF) */}
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" aria-hidden tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) chosen(f); }} />
      {status && status.kind !== "reading" && <p role="status" className={`mt-1 text-sm ${status.kind === "error" ? "text-[#8a3a1a]" : "text-[#3f5a2a]"}`}>{status.text}</p>}
      {fitting && createPortal(<PaperEdit src={fitting.url} mode="new" onKeep={(e) => void keep(fitting.file, e)} onAsIs={() => void keep(fitting.file)} onCancel={endFitting} />, document.body)}
    </div>
  );
}

/** All of them, full screen: each to show, one more to keep, one to take off the list */
function BorderSheet({ tripId, border, copies, thumbs, offline, vault, partner, answers, at, onClose }: {
  tripId: string; border: Border; copies: BorderCopy[]; thumbs: Record<string, string>; offline: boolean; vault: VaultPaperRef[];
  partner: string | null; answers: DeskAnswer[]; at?: "answers"; onClose: () => void;
}) {
  useBackToClose(true, onClose);
  const { showing, show, close, missing } = useShowing(tripId);
  const { desk, openDesk, closeDesk } = useDesk(copies);
  const { fit, editor } = useFitKept(tripId);
  useEffect(() => { if (at === "answers") document.getElementById("officer-asks")?.scrollIntoView({ block: "start" }); }, [at]);
  const allMine = copies.every((c) => c.mine && c.share === "me") && (copies.length > 0 || vault.length > 0);
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#faf8f5] flex flex-col" role="dialog" aria-modal="true" aria-label={`Papers for immigration in ${border.country}`}>
      <div className="flex items-center justify-between gap-2 px-4 border-b border-[#e0d8cc]" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <h2 className="min-w-0 text-[17px] font-semibold text-[#3a3128] truncate">Papers for immigration in {border.country}</h2>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#3a3128]">Done</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 32px)" }}>
        <p className="text-sm text-[#514636] mt-3">{arrivalWords(border)}</p>
        {/* (adding sits first, above the rows: under six rows nobody found it) */}
        {offline
          ? <p className="text-[13px] text-[#6b5d4a] mt-2">No signal now: a paper can be added once there's signal.</p>
          : <KeepForBorder tripId={tripId} country={border.country} more={copies.length > 0} />}
        {(copies.length > 0 || vault.length > 0) && (
          <ul className="mt-2 divide-y divide-[#e0d8cc]">
            {copies.map((c) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} onDesk={openDesk} onFit={(x) => void fit(x)} big missing={missing === c.id} canTakeOff={!offline} partner={partner} offline={offline} />)}
            {vault.map((p) => <VaultLine key={p.id} tripId={tripId} paper={p} all={vault} offline={offline} big />)}
          </ul>
        )}
        <p className="text-[13px] text-[#6b5d4a] mt-3">
          {allMine ? "Only you see these. " : ""}
          {copies.length === 0 ? "" : vault.length > 0
            ? `This phone keeps its own copy of ${copies.length === 1 ? "the paper you kept, so it opens" : "the papers you kept, so they open"} with no signal.`
            : "This phone keeps its own copy, so they open with no signal."}
        </p>
        <OfficerCard answers={answers} />
      </div>
      {desk && <DeskView c={desk} onFull={() => void show(desk, "paper")} onClose={closeDesk} />}
      {showing && <ShowFull s={showing} onClose={close} />}
      {editor}
    </div>,
    document.body,
  );
}

/** "You land at Hanoi Noi Bai (HAN) on Tue, Dec 15." */
function arrivalWords(b: Border): string {
  return b.airport ? `You land at ${b.airport} on ${borderDay(b)}.` : `You arrive in ${b.country} on ${borderDay(b)}.`;
}

/**
 * The line on Home (no `date`) or on a day's page (`date`: only on the day of a landing, before it's over). Nothing when
 * no border is within three days (Home), or the day has none.
 */
export default function BorderPapers({ tripId, data, me, tz, date, className = "", simple = false }: { tripId: string; data: TripGuideData; me: string | null; tz: string; date?: string; className?: string; simple?: boolean }) {
  const borders = useMemo(() => papersBorders(data, me, tz), [data, me, tz]);
  // (the time moves on: looked at again each minute)
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 60_000); return () => clearInterval(t); }, []);
  const near = useMemo((): { border: Border; phase: BorderPhase } | null => {
    const now = new Date();
    if (!date) return borderNow(borders, now);
    const b = borders.find((x) => x.date === date);
    if (!b) return null;
    const w = landingWindow(b);
    if (now >= w.to) return null;
    return { border: b, phase: now >= w.from ? "landing" : "soon" };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [borders, date, tick]);
  const { copies, saving, offline, partner } = useBorderCopies(tripId, near?.border.country ?? null);
  const thumbs = useThumbs(tripId, copies);
  const vault = useMyVaultPapers(tripId, !!near);
  const [open, setOpen] = useState<false | "list" | "answers">(false);
  const { showing, show, close, missing } = useShowing(tripId);
  const { desk, openDesk, closeDesk } = useDesk(copies);
  const answers = useMemo(() => (near ? deskAnswers(data, me, near.border) : []), [data, me, near]);
  if (!near || copies === null) return null;
  // (under the start-simple switch, with nothing kept this card is only an ask to prepare, and it led the first screen of
  // someone who had already landed. Ken, Dec 19 2026: "nobody will touch the application until they're already in
  // country". It shows for someone who has kept a paper; the way in for everyone else is Home's list)
  if (simple && copies.length === 0) return null;
  const { border, phase } = near;
  const sheet = open && <BorderSheet tripId={tripId} border={border} copies={copies} thumbs={thumbs} offline={offline} vault={vault} partner={partner} answers={answers} at={open === "answers" ? "answers" : undefined} onClose={() => setOpen(false)} />;
  const n = copies.length;
  // (the list opens once there's anything in it: a kept paper, or the passport in the vault)
  const canOpen = n > 0 || vault.length > 0;
  if (phase === "landing" && n > 0) {
    return (
      <section data-border-papers="landing" className={`rounded-xl bg-white border-2 border-[#3a3128] px-3 py-2 ${className}`} aria-label={`Papers for immigration in ${border.country}`}>
        <h3 className="text-[16px] font-semibold text-[#3a3128]">Papers for immigration in {border.country}</h3>
        <ul className="divide-y divide-[#e0d8cc]">
          {copies.map((c) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} onDesk={openDesk} missing={missing === c.id} />)}
          {vault.map((p) => <VaultLine key={p.id} tripId={tripId} paper={p} all={vault} offline={offline} />)}
        </ul>
        <div className="flex flex-wrap gap-x-5">
          {answers.length > 0 && <button onClick={() => setOpen("answers")} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2">If the officer asks</button>}
          <button onClick={() => setOpen("list")} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Add or change them</button>
        </div>
        {sheet}
        {desk && <DeskView c={desk} onFull={() => void show(desk, "paper")} onClose={closeDesk} />}
        {showing && <ShowFull s={showing} onClose={close} />}
      </section>
    );
  }
  return (
    <section data-border-papers={phase} className={`rounded-lg bg-white/70 border border-[#e0d8cc] px-3 py-2 ${className}`} aria-label={`Papers for immigration in ${border.country}`}>
      <button onClick={() => (canOpen ? setOpen("list") : undefined)} disabled={!canOpen} className="block w-full text-left disabled:cursor-default">
        <span className="block text-[15px] font-medium text-[#3a3128]">Papers for immigration in {border.country}{canOpen ? " ›" : ""}</span>
        <span className="block text-sm text-[#514636] mt-0.5">
          {arrivalWords(border)}{" "}
          {n === 0
            ? `Keep here what you'll show at immigration, like a visa or an arrival QR code, and it opens with no signal.${vault.some((p) => p.type === "passport") ? " Your passport is on the list too, behind Face ID." : ""}`
            : saving ? `${n === 1 ? "One paper is" : `${n} papers are`} ready.` : `${n === 1 ? "One paper is ready and opens" : `${n} papers are ready and open`} with no signal.`}
        </span>
      </button>
      {n > 0 && (
        <div className="flex gap-2 mt-2" aria-hidden>
          {copies.slice(0, 4).map((c) => (
            <button key={c.id} tabIndex={-1} onClick={() => setOpen("list")} className="w-10 h-[52px] rounded-md overflow-hidden border border-[#e0d8cc] bg-[#f0ebe3] flex items-center justify-center">
              {thumbs[c.id] ? <img src={thumbs[c.id]} alt="" className="w-full h-full object-cover" /> : <span className="text-[10px] text-[#6b5d4a]">{c.pdf ? "PDF" : "Photo"}</span>}
            </button>
          ))}
        </div>
      )}
      {n === 0 && (offline
        ? <p className="text-[13px] text-[#6b5d4a] mt-1">No signal now: papers can be added once there's signal.</p>
        : <KeepForBorder tripId={tripId} country={border.country} />)}
      {/* (with nothing kept the heading opens nothing, and where you're staying and the flight you came on were out of
          reach at the desk; fresh look, Dec 15 2026) */}
      {n === 0 && answers.length > 0 && <button onClick={() => setOpen("answers")} className="min-h-[44px] mt-1 text-[15px] text-[#3a3128] underline underline-offset-2" data-officer-open>If the officer asks ›</button>}
      {sheet}
    </section>
  );
}

/**
 * Home's first screen (behind the start-simple switch): on a day this person crosses a border, one plain row in today's
 * card. With a paper kept for it (Batch 232b), the papers row's own words, opening the papers kept. With nothing kept and
 * at least one answer from the plan for the desk (Batch 232m-5, the lead: Ken, Dec 13 2026, "the arrival at a desk in
 * front of a person who's going to ask certain questions… make sure that all of the information is available at a tap"),
 * "Entering Cambodia today · If the officer asks ›", opening those answers alone (DeskSheet), nothing that asks for a
 * paper. Nobody who does not cross that day sees either row. `children` places it: inside the border's landing window
 * (inLandingWindow, looked at again each minute) `first` is true and the card draws it as its first row; else it sits
 * right after today's own lines, above Tonight (Batch 232m-6).
 */
export function BorderPapersToday({ tripId, data, me, tz, date, children }: {
  tripId: string; data: TripGuideData; me: string | null; tz: string; date: string;
  children: (papers: { row: ReactNode; first: boolean }) => ReactNode;
}) {
  const borders = useMemo(() => papersBorders(data, me, tz), [data, me, tz]);
  const border = borders.find((b) => b.date === date) || null;
  const { copies, offline, partner } = useBorderCopies(tripId, border?.country ?? null);
  const thumbs = useThumbs(tripId, copies);
  const vault = useMyVaultPapers(tripId, !!border);
  const answers = useMemo(() => (border ? deskAnswers(data, me, border) : []), [data, me, border]);
  const [open, setOpen] = useState(false);
  // (the time moves on: the window looked at again each minute, on a border's day only)
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!border) return;
    const t = setInterval(() => setTick((x) => x + 1), 60_000);
    return () => clearInterval(t);
  }, [border]);
  const kept = !!border && !!copies && copies.length > 0;
  const desk = !!border && !!copies && copies.length === 0 && answers.length > 0;
  const row = kept
    ? <button type="button" onClick={() => setOpen(true)} data-papers-today className="w-full text-left min-h-[44px] text-sm text-[#514636]">{GUIDE_TITLE} ›</button>
    : desk
    ? <button type="button" onClick={() => setOpen(true)} data-desk-today className="w-full text-left min-h-[44px] text-sm text-[#514636]">{deskRowWords(border!.country)}</button>
    : null;
  const first = !!row && inLandingWindow(border!);
  return (
    <>
      {children({ row, first })}
      {open && kept && <BorderSheet tripId={tripId} border={border!} copies={copies!} thumbs={thumbs} offline={offline} vault={vault} partner={partner} answers={answers} onClose={() => setOpen(false)} />}
      {open && desk && <DeskSheet border={border!} answers={answers} onClose={() => setOpen(false)} />}
    </>
  );
}

/** What "Entering Cambodia today · If the officer asks ›" opens (Batch 232m-5): production's "If the officer asks" answers
 *  alone, full screen, in their own card; nothing that asks for a paper */
function DeskSheet({ border, answers, onClose }: { border: Border; answers: DeskAnswer[]; onClose: () => void }) {
  useBackToClose(true, onClose);
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#faf8f5] flex flex-col" role="dialog" aria-modal="true" aria-label="If the officer asks" data-desk-sheet>
      <div className="flex items-center justify-between gap-2 px-4 border-b border-[#e0d8cc]" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <h2 className="min-w-0 text-[17px] font-semibold text-[#3a3128] truncate">Entering {border.country} today</h2>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#3a3128]">Done</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 32px)" }}>
        <OfficerCard answers={answers} />
      </div>
    </div>,
    document.body,
  );
}

/**
 * Under the passport Scout's button opened: the papers for immigration, when a border is near (from three days before
 * the landing until three hours after). Its list opens above the passport; the passport is in that list too.
 */
export function NearBorderPapers({ tripId, className = "px-4 pb-4" }: { tripId: string; className?: string }) {
  const { user } = useAuth();
  const me = user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(() => savedGuideData(tripId));
  useEffect(() => {
    let live = true;
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stays */ });
    return () => { live = false; };
  }, [tripId]);
  const near = useMemo(() => (data ? borderNow(papersBorders(data, me, data.trip.timeZone || "Asia/Tokyo")) : null), [data, me]);
  const { copies, offline, partner } = useBorderCopies(tripId, near?.border.country ?? null);
  const thumbs = useThumbs(tripId, copies);
  const vault = useMyVaultPapers(tripId, !!near);
  const [open, setOpen] = useState(false);
  const answers = useMemo(() => (near && data ? deskAnswers(data, me, near.border) : []), [data, me, near]);
  if (!near || copies === null) return null;
  const n = copies.length;
  return (
    <div className={className} data-near-border>
      <button onClick={() => setOpen(true)} className="block w-full text-left rounded-lg bg-white border border-[#e0d8cc] px-3 py-2 min-h-[44px]">
        <span className="block text-[15px] font-medium text-[#3a3128]">Papers for immigration in {near.border.country} ›</span>
        <span className="block text-sm text-[#514636]">
          {n === 0 ? "None kept yet. A visa or an arrival QR code can be kept there." : `${n === 1 ? "One paper is kept there, and it opens" : `${n} papers are kept there, and they open`} with no signal.`}
        </span>
      </button>
      {open && <BorderSheet tripId={tripId} border={near.border} copies={copies} thumbs={thumbs} offline={offline} vault={vault} partner={partner} answers={answers} onClose={() => setOpen(false)} />}
    </div>
  );
}

/**
 * Profile's Visa section: a visa is added as a picture (Ken, Dec 13 2026: "The Visa in the vault should be that I take a
 * picture and it parses the all required information, not that I have to put in the information and never get a
 * picture"). Scout reads its numbers and which country it is for; it joins that country's papers for immigration, where
 * the phone keeps its own copy. Typing the details stays, as the second way. Listed here: the visas kept as pictures.
 * `kind="passport"`: the same for a picture of the passport's main page (Ken, Dec 13 2026: "ideally, a picture of the main
 * page"), which shows with the papers for immigration at every border and opens with no signal.
 */
export function VisaPictures({ tripId, onType, kind = "visa", onKept, also }: { tripId: string; onType?: () => void; kind?: "visa" | "passport"; onKept?: (id: string) => void; also?: string[] }) {
  const passport = kind === "passport";
  const { user } = useAuth();
  const me = user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(() => savedGuideData(tripId));
  useEffect(() => {
    let live = true;
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stays */ });
    return () => { live = false; };
  }, [tripId]);
  const countries = useMemo(() => (data ? [...new Set(papersBorders(data, me, data.trip.timeZone || "Asia/Tokyo").map((b) => b.country))] : []), [data, me]);
  const { copies, offline, partner } = useBorderCopies(tripId, "*");
  // (kept here a moment ago: listed at once, before Scout has said it is a visa)
  const [mine, setMine] = useState<string[]>([]);
  // (also: pictures the walk-through remembers were added as this kind, listed whatever Scout made of them)
  const visas = useMemo(() => (copies || []).filter((c) => c.desk?.kind === kind || (mine.includes(c.id) && !c.desk) || !!also?.includes(c.id)), [copies, mine, kind, also]);
  const thumbs = useThumbs(tripId, visas);
  const { showing, show, close, missing } = useShowing(tripId);
  const { desk, openDesk, closeDesk } = useDesk(copies);
  const { fit, editor } = useFitKept(tripId);
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ kind: "reading" | "kept" | "error"; text: string } | null>(null);
  const [fitting, setFitting] = useState<{ file: File; url: string } | null>(null);
  // (Scout couldn't tell which country: the person says)
  const [asking, setAsking] = useState<{ id: string; title: string } | null>(null);
  const endFitting = () => setFitting((f) => { if (f) URL.revokeObjectURL(f.url); return null; });
  const chosen = (file: File) => {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) { void keep(file); return; }
    setFitting({ file, url: URL.createObjectURL(file) });
  };
  const paste = async () => {
    setStatus(null);
    const f = await pastedFile();
    if (f instanceof File) chosen(f); else setStatus({ kind: "error", text: f.error });
  };
  const keep = async (file: File, fitted?: Edited) => {
    endFitting();
    setAsking(null);
    setStatus({ kind: "reading", text: "Reading it…" });
    const r = await keepPaperFile(tripId, file, fitted, passport ? countries[0] : { borders: countries });
    if ("error" in r) { setStatus({ kind: "error", text: r.error }); return; }
    setMine((m) => [...m, r.paper.id]);
    onKept?.(r.paper.id);
    if (passport) {
      setStatus({ kind: "kept", text: "Saved. It shows with your papers for immigration at every border. Only you see it." });
      window.dispatchEvent(new Event(CHANGED));
    } else if (r.paper.border) {
      setStatus({ kind: "kept", text: `Saved “${r.paper.title}” with your papers for immigration in ${r.paper.border}. Only you see it.` });
      window.dispatchEvent(new Event(CHANGED));
    } else {
      setStatus(null);
      setAsking({ id: r.paper.id, title: r.paper.title });
    }
  };
  const forCountry = async (country: string | null) => {
    if (!asking) return;
    const a = asking;
    setAsking(null);
    if (!country) { setStatus({ kind: "kept", text: `Saved “${a.title}” in Notes, with your papers. Only you see it.` }); return; }
    try {
      await setPaperBorder(a.id, country);
      setStatus({ kind: "kept", text: `Saved “${a.title}” with your papers for immigration in ${country}. Only you see it.` });
      window.dispatchEvent(new Event(CHANGED));
    } catch { setStatus({ kind: "error", text: "That didn't save just now. The picture is kept in Notes, with your papers." }); }
  };
  // (a passport's picture is kept with a border's papers: with no border on this person's trip there's nowhere to show it)
  if (passport && countries.length === 0 && visas.length === 0) return null;
  return (
    <div className="mb-2" data-visa-pictures={kind}>
      {visas.length > 0 && (
        <ul className="divide-y divide-[#e0d8cc]">
          {visas.map((c) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} onDesk={openDesk} onFit={(x) => void fit(x)} big where missing={missing === c.id} canTakeOff={!offline} partner={c.share !== "me" ? partner : null} offline={offline} />)}
        </ul>
      )}
      {offline ? <p className="text-[13px] text-[#6b5d4a]">No signal now: a {passport ? "picture" : "visa"} can be added once there's signal.</p> : passport && countries.length === 0 ? null : (
        <>
          <div className="flex flex-wrap gap-2 mt-1">
            <button onClick={() => input.current?.click()} disabled={status?.kind === "reading"}
              className={`min-h-[44px] px-4 rounded-xl text-[15px] disabled:opacity-60 ${visas.length ? "bg-[#f0ebe3] text-[#514636]" : "bg-[#3a3128] text-white font-medium"}`}>
              {status?.kind === "reading" ? "Reading it…" : passport ? (visas.length ? "Add another picture" : "Add a picture of its main page") : visas.length ? "Add another visa" : "Add a visa from a picture"}
            </button>
            {status?.kind !== "reading" && <button onClick={() => void paste()} className="min-h-[44px] px-4 rounded-xl text-[15px] bg-[#f0ebe3] text-[#514636]">Paste a picture</button>}
          </div>
          {visas.length === 0 && <p className="text-[13px] text-[#6b5d4a] mt-1">{passport
            ? "A photo of the page with your picture on it. It opens without your PIN, and with no signal."
            : "A photo, a screenshot or the PDF. Scout reads its numbers so you can copy them."}</p>}
          <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" aria-hidden tabIndex={-1}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) chosen(f); }} />
        </>
      )}
      {status && status.kind !== "reading" && <p role="status" className={`mt-1 text-sm ${status.kind === "error" ? "text-[#8a3a1a]" : "text-[#3f5a2a]"}`}>{status.text}</p>}
      {asking && (
        <div className="mt-2" role="group" aria-label="Which country is this visa for?" data-visa-country>
          <p className="text-[15px] text-[#3a3128]">Which country is this visa for?</p>
          <div className="flex flex-wrap gap-2 mt-1">
            {countries.map((c) => <button key={c} onClick={() => void forCountry(c)} className="min-h-[44px] px-4 rounded-xl bg-[#f0ebe3] text-[15px] text-[#3a3128]">{c}</button>)}
            <button onClick={() => void forCountry(null)} className="min-h-[44px] px-4 rounded-xl bg-[#f0ebe3] text-[15px] text-[#514636]">{countries.length ? "None of these" : "Keep it in Notes"}</button>
          </div>
        </div>
      )}
      {onType && <button onClick={onType} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Type the details instead</button>}
      {fitting && createPortal(<PaperEdit src={fitting.url} mode="new" onKeep={(e) => void keep(fitting.file, e)} onAsIs={() => void keep(fitting.file)} onCancel={endFitting} />, document.body)}
      {desk && <DeskView c={desk} onFull={() => void show(desk, "paper")} onClose={closeDesk} />}
      {showing && <ShowFull s={showing} onClose={close} />}
      {editor}
    </div>
  );
}

/* ───────────────────────── The walk-through (Batch 200, Dec 14 2026) ─────────────────────────
 * Ken: "What do you think of a button on [a traveler]'s page saying: "If you want a BACKUP copy of your travel documents in
 * Wander taken with your phone camera, I can walk you through that." And then brief clear step by step wizard like
 * process allowing photos, extraction of data, ability to skip items, etc based on best practices." (That traveler lands
 * alone, new to Wander.) A guided front on what exists: the passport's picture, each border's papers, Scout's reading
 * of their numbers, the phone's own copy. One step for the passport, one for each border still ahead of the person,
 * one to see them open with no signal. Any step can be skipped; "Later" keeps the place.
 * One BORDER a step, not one paper: Wander can't know which papers a person's passport needs in a country, so a step
 * says what such papers are and takes as many as the person has.
 */
const guideKey = (tripId: string) => `wander:papers-guide:${tripId}`;
type GuideMark = { step?: number; home?: "later"; passports?: string[] };
const guideMark = (tripId: string): GuideMark => {
  try { const m = JSON.parse(localStorage.getItem(guideKey(tripId)) || "{}"); return m && typeof m === "object" ? m : {}; } catch { return {}; }
};
const markGuide = (tripId: string, m: GuideMark) => {
  try { localStorage.setItem(guideKey(tripId), JSON.stringify({ ...guideMark(tripId), ...m })); } catch { /* it opens on its first step again */ }
};
/** The borders still ahead of this person: each until three hours after its landing */
const bordersAhead = (borders: Border[], now: Date = new Date()) => borders.filter((b) => now < landingWindow(b).to);
const GUIDE_TITLE = "A backup of your travel papers";

function PapersGuide({ tripId, borders, onClose }: { tripId: string; borders: Border[]; onClose: () => void }) {
  useBackToClose(true, onClose);
  // 0 what it is · 1 the passport · 2… a border each · last: seeing them with no signal
  const last = borders.length + 2;
  const [step, setStep] = useState(() => Math.min(Math.max(Number(guideMark(tripId).step) || 0, 0), last));
  const go = (n: number) => { markGuide(tripId, { step: n }); setStep(n); };
  const { copies, offline, partner, saving } = useBorderCopies(tripId, "*");
  const thumbs = useThumbs(tripId, copies);
  const { showing, show, close, missing } = useShowing(tripId);
  const { desk, openDesk, closeDesk } = useDesk(copies);
  const { fit, editor } = useFitKept(tripId);
  // (a passport's picture kept here, remembered on this phone: never listed under a country's step, even before Scout has said what it is)
  const [passportIds, setPassportIds] = useState<string[]>(() => { const p = guideMark(tripId).passports; return Array.isArray(p) ? p : []; });
  const keptPassport = (id: string) => { const n = [...passportIds, id]; markGuide(tripId, { passports: n }); setPassportIds(n); };
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [step]);
  const all = copies || [];
  const isPassport = (c: BorderCopy) => c.desk?.kind === "passport" || passportIds.includes(c.id);
  const border = step >= 2 && step < last ? borders[step - 2] : null;
  const forBorder = (b: Border) => all.filter((c) => same(c.border || "", b.country) && !isPassport(c));
  const here = step === 1 ? all.filter(isPassport) : border ? forBorder(border) : [];
  const noPapers = [...new Set(borders.filter((b) => forBorder(b).length === 0).map((b) => b.country))];
  const stillToAdd = [...(all.some(isPassport) ? [] : ["your passport's photo page"]), ...(noPapers.length ? [`papers for ${namesInWords(noPapers)}`] : [])];
  const row = (c: BorderCopy) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} onDesk={openDesk} onFit={(x) => void fit(x)} big where={step === last} missing={missing === c.id} canTakeOff={!offline} partner={partner} offline={offline} />;
  const done = () => { markGuide(tripId, { step: 0, home: "later" }); onClose(); };
  const h = "text-[19px] font-semibold text-[#3a3128] mt-4";
  const p = "text-[15px] text-[#514636] mt-2";
  const dark = step === 0 || step === last || here.length > 0;
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#faf8f5] flex flex-col" role="dialog" aria-modal="true" aria-label={GUIDE_TITLE} data-papers-guide={step}>
      <div className="flex items-center justify-between gap-2 px-4 border-b border-[#e0d8cc]" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        {step > 0
          ? <button onClick={() => go(step - 1)} className="shrink-0 min-h-[44px] min-w-[64px] text-left text-[15px] text-[#3a3128]">‹ Back</button>
          : <span className="shrink-0 min-w-[64px]" />}
        <p className="min-w-0 text-[15px] text-[#6b5d4a] truncate" aria-live="polite">{step > 0 ? `Step ${step} of ${last}` : ""}</p>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-right text-[15px] font-medium text-[#3a3128]">{step === 0 ? "Not now" : "Later"}</button>
      </div>
      <div ref={body} className="flex-1 overflow-y-auto px-4 pb-6">
        {step === 0 && (
          <>
            <h2 className={h}>{GUIDE_TITLE}</h2>
            <p className={p}>Pictures of your passport and of what you'll show at immigration, kept on this phone so they open with no signal. It takes a few minutes.</p>
            <ol className="mt-3 space-y-1.5 text-[15px] text-[#3a3128] list-decimal pl-6" data-guide-steps>
              <li>Your passport's photo page</li>
              {borders.map((b) => <li key={`${b.country}${b.date}`}>{b.country}: {b.airport ? "you land" : "you arrive"} {borderDay(b)}</li>)}
              <li>A look at them with no signal</li>
            </ol>
            <p className={p}>Skip anything you don't have yet. You can stop at any step and pick it up later. Only you see what you keep.</p>
          </>
        )}
        {step === 1 && (
          <>
            <h2 className={h}>Your passport</h2>
            <p className={p}>Open it to the page with your photo. Lay it flat in good light, and keep the whole page in the picture, down to the two lines of letters at the bottom.</p>
            <div className="mt-3"><VisaPictures tripId={tripId} kind="passport" onKept={keptPassport} also={passportIds} /></div>
          </>
        )}
        {border && (
          <>
            <h2 className={h}>{border.country}</h2>
            <p className={p}>{arrivalWords(border)} If you have anything to show at immigration there, add it here: a visa or e-visa, an arrival form, a QR code.</p>
            <p className="text-sm text-[#6b5d4a] mt-1">From an email or a website, a screenshot or the PDF is sharper than a photo of a screen. Scout reads each paper's numbers so you can copy them at the desk.</p>
            {offline
              ? <p className="text-[13px] text-[#6b5d4a] mt-2">No signal now: a paper can be added once there's signal.</p>
              : <KeepForBorder key={`${border.country}${border.date}`} tripId={tripId} country={border.country} more={here.length > 0} />}
            {here.length > 0 && <ul className="mt-2 divide-y divide-[#e0d8cc]">{here.map(row)}</ul>}
          </>
        )}
        {step === last && (
          <>
            <h2 className={h}>See them with no signal</h2>
            {all.length === 0
              ? <p className={p} data-guide-missing>Nothing is kept yet. This stays in Profile, under Your Documents, for when you have your papers.</p>
              : (
                <>
                  <p className={p}>{saving ? "Saving them on this phone…" : "This phone has its own copy of each one. To be sure, turn on Airplane Mode, tap Full page on each, then turn Airplane Mode off."}</p>
                  <ul className="mt-2 divide-y divide-[#e0d8cc]">{all.map(row)}</ul>
                  {stillToAdd.length > 0 && <p className={p} data-guide-missing>Still to add: {stillToAdd.join(", and ")}. This stays in Profile, under Your Documents.</p>}
                </>
              )}
          </>
        )}
      </div>
      <div className="px-4 pt-2 border-t border-[#e0d8cc]" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)" }}>
        <button onClick={() => (step === last ? done() : go(step + 1))} data-guide-next
          className={`w-full min-h-[48px] rounded-xl text-[16px] font-medium ${dark ? "bg-[#3a3128] text-white" : "bg-[#f0ebe3] text-[#3a3128]"}`}>
          {step === 0 ? "Start" : step === last ? "Done" : here.length > 0 ? "Next" : "Skip for now"}
        </button>
      </div>
      {desk && <DeskView c={desk} onFull={() => void show(desk, "paper")} onClose={closeDesk} />}
      {showing && <ShowFull s={showing} onClose={close} />}
      {editor}
    </div>,
    document.body,
  );
}

/**
 * Home's way into it, for someone with a border ahead and nothing kept: a box, or one line when the border's own box
 * (three days before a landing) is already asking for papers just above. "Not now" takes it off Home; Profile keeps it.
 */
export function PapersGuideOffer({ tripId, data, me, tz, className = "" }: { tripId: string; data: TripGuideData; me: string | null; tz: string; className?: string }) {
  const borders = useMemo(() => papersBorders(data, me, tz), [data, me, tz]);
  const ahead = useMemo(() => bordersAhead(borders), [borders]);
  const { copies, offline } = useBorderCopies(tripId, ahead.length ? "*" : null);
  const [open, setOpen] = useState(false);
  const [later, setLater] = useState(() => guideMark(tripId).home === "later");
  const [said, setSaid] = useState(false);
  if (!ahead.length) return null;
  const offer = !later && !offline && copies !== null && copies.length === 0;
  const near = !!borderNow(borders);
  const countries = [...new Set(ahead.map((b) => b.country))];
  return (
    <>
      {said
        ? <p role="status" className={`text-sm text-[#514636] ${className}`} data-papers-guide-later>The walk-through stays in Profile, under Your Documents.</p>
        : !offer ? null
        : near
          ? <button onClick={() => setOpen(true)} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2" data-papers-guide-offer="line">Walk me through all my travel papers</button>
          : (
            <section data-papers-guide-offer="box" className={`rounded-lg bg-white/70 border border-[#e0d8cc] px-3 py-2 ${className}`} aria-label={GUIDE_TITLE}>
              <h3 className="text-[15px] font-medium text-[#3a3128]">{GUIDE_TITLE}</h3>
              <p className="text-sm text-[#514636] mt-0.5">Pictures of your passport and of what you'll show at immigration in {namesInWords(countries)}, kept on this phone so they open with no signal. I can walk you through it.</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <button onClick={() => setOpen(true)} className="min-h-[44px] px-4 rounded-xl text-[15px] bg-[#3a3128] text-white font-medium">Walk me through it</button>
                <button onClick={() => { markGuide(tripId, { home: "later" }); setLater(true); setSaid(true); }} className="min-h-[44px] px-4 rounded-xl text-[15px] bg-[#f0ebe3] text-[#514636]">Not now</button>
              </div>
            </section>
          )}
      {open && <PapersGuide tripId={tripId} borders={ahead} onClose={() => { setOpen(false); setLater(guideMark(tripId).home === "later"); }} />}
    </>
  );
}

/**
 * Home's list row into the walk-through (Batch 224, behind the start-simple switch): the offer's own rule (a border ahead
 * and no paper kept), without its "Not now", since a row does not nag. Gone once a paper is kept. `sheet` is the
 * walk-through, drawn by whoever draws the row.
 */
export function usePapersRow(tripId: string, on: boolean): { owed: boolean; open: () => void; sheet: ReactNode; countries: string[] } {
  const { user } = useAuth();
  const me = user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(() => (on ? savedGuideData(tripId) : null));
  useEffect(() => {
    if (!on) return;
    let live = true;
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stays */ });
    return () => { live = false; };
  }, [tripId, on]);
  const ahead = useMemo(() => (data ? bordersAhead(papersBorders(data, me, data.trip.timeZone || "Asia/Tokyo")) : []), [data, me]);
  const { copies, offline } = useBorderCopies(tripId, on && ahead.length ? "*" : null);
  const [shown, setShown] = useState(false);
  const owed = on && ahead.length > 0 && !offline && copies !== null && copies.length === 0;
  const sheet = shown && ahead.length ? <PapersGuide tripId={tripId} borders={ahead} onClose={() => setShown(false)} /> : null;
  return { owed, open: () => setShown(true), sheet, countries: [...new Set(ahead.map((b) => b.country))] };
}

/** Profile's line into it, for anyone with a border ahead */
export function PapersGuideLink({ tripId, className = "" }: { tripId: string; className?: string }) {
  const { user } = useAuth();
  const me = user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(() => savedGuideData(tripId));
  useEffect(() => {
    let live = true;
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stays */ });
    return () => { live = false; };
  }, [tripId]);
  const ahead = useMemo(() => (data ? bordersAhead(papersBorders(data, me, data.trip.timeZone || "Asia/Tokyo")) : []), [data, me]);
  const [open, setOpen] = useState(false);
  if (!ahead.length) return null;
  return (
    <div className={className} data-papers-guide-link>
      <button onClick={() => setOpen(true)} className="block w-full text-left rounded-lg bg-white border border-[#e0d8cc] px-3 py-2 min-h-[44px] text-[15px] font-medium text-[#3a3128]">Walk me through my travel papers ›</button>
      {open && <PapersGuide tripId={tripId} borders={ahead} onClose={() => setOpen(false)} />}
    </div>
  );
}
