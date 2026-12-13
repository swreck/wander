/**
 * Papers for immigration (Ken, Dec 12 2026: "can we somehow link to the immigration documents in a way that can actually
 * be used at immigration?"; on his yes: "think through the actual experience and use case of the person arriving and the
 * timing of needing certain documents… including showing the QR code in case they scan that at immigration").
 *
 * The person's day, as built for:
 *  - Days before, at home or at the hotel, with signal: Home says which border is next and asks for its papers ("Keep a
 *    paper for Vietnam"). Each is kept Just me, and the phone keeps its own copy (lib/borderCopy.ts).
 *  - On the plane, phone in airplane mode: the same line opens them, from the phone's copy.
 *  - From two hours before landing to three hours after: they lead Home, each with "Show it" and, when Wander found one on
 *    it, "QR code": the code alone, large, on white, the screen kept awake while it shows.
 * Where: Home's today card (TripGlance), and the landing day's page (DayPage).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PictureViewer from "./PictureViewer";
import useBackToClose from "../hooks/useBackToClose";
import { bordersFor, borderNow, landingWindow, borderDay, type Border, type BorderPhase } from "../lib/borders";
import { savedBorderCopies, saveBorderCopies, copyAddress, type BorderCopy } from "../lib/borderCopy";
import { borderPapersOf, keepPaperFile, setPaperBorder } from "../lib/papers";
import { guideData, savedGuideData, type TripGuideData } from "../lib/guideData";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { VaultPaperDialog, type VaultPaperRef } from "./VaultPaper";

const CHANGED = "wander:papers-changed";
const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z]/g, "") === b.toLowerCase().replace(/[^a-z]/g, "");

/** This person's papers for a country: the phone's copy at once, then brought up to date when there's signal */
function useBorderCopies(tripId: string, country: string | null) {
  const [all, setAll] = useState<BorderCopy[] | null>(null);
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
  const mine = useMemo(() => (all && country ? all.filter((c) => same(c.border, country)) : null), [all, country]);
  return { copies: mine, saving, offline };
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

/** What's open full screen: the paper, or its QR code */
type Showing = { copy: BorderCopy; what: "paper" | "qr"; url: string; pdfFile?: boolean } | null;

function useShowing(tripId: string) {
  const [showing, setShowing] = useState<Showing>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const show = async (copy: BorderCopy, what: "paper" | "qr") => {
    setMissing(null);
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

function ShowFull({ s, onClose }: { s: NonNullable<Showing>; onClose: () => void }) {
  if (s.what === "qr") return <QrView src={s.url} title={s.copy.title} onClose={onClose} />;
  return createPortal(<PictureViewer src={s.url} alt={s.copy.title} title={s.copy.title} pdf={s.pdfFile} onClose={onClose} />, document.body);
}

/** One paper: its picture, what it is, and the two ways to show it */
function PaperLine({ c, thumb, onShow, big, missing, canTakeOff }: { c: BorderCopy; thumb?: string; onShow: (c: BorderCopy, what: "paper" | "qr") => void; big?: boolean; missing?: boolean; canTakeOff?: boolean }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <li className={`flex gap-3 ${big ? "py-2" : "py-1.5"}`}>
      <button onClick={() => onShow(c, "paper")} aria-label={`Show ${c.title}`}
        className={`shrink-0 ${big ? "w-16 h-[84px]" : "w-12 h-16"} rounded-lg overflow-hidden border border-[#e0d8cc] bg-[#f0ebe3] flex items-center justify-center`}>
        {thumb ? <img src={thumb} alt="" className="w-full h-full object-cover" /> : <span className="text-[11px] font-medium text-[#6b5d4a]">{c.pdf ? "PDF" : "Photo"}</span>}
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-[#3a3128] [overflow-wrap:anywhere]">{c.title}</p>
        {!c.mine && <p className="text-xs text-[#6b5d4a]">Kept by {c.authorName}</p>}
        <div className="flex flex-wrap gap-x-5">
          <button onClick={() => onShow(c, "paper")} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2">Show it</button>
          {c.qr && <button onClick={() => onShow(c, "qr")} className="min-h-[44px] text-[15px] text-[#3a3128] underline underline-offset-2">QR code</button>}
          {canTakeOff && c.mine && !asking && <button onClick={() => setAsking(true)} className="min-h-[44px] text-sm text-[#6b5d4a] underline underline-offset-2">Take off the list</button>}
          {/* ("Not for immigration" read as Wander's verdict on the paper, in grey beside a paper with no code: the fresh
              walk of Dec 13. It is an action, worded as one and drawn like its neighbors) */}
        </div>
        {missing && <p role="status" className="text-sm text-[#8a3a1a]">This one isn't saved on this phone yet. Open Wander once with signal.</p>}
        {/* (a photo of a printed page whose code is small: Wander finds none, and a person who expected one would learn it
            only at the desk. The fresh walk of Dec 13. In the list only, never in the box that leads at the landing) */}
        {big && !missing && !c.pdf && !c.qr && <p className="text-sm text-[#6b5d4a]">No QR code found on this photo. If the paper has one, a screenshot of it from the website shows it sharper.</p>}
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

/** "Keep a paper for Vietnam": a photo, a screenshot or a PDF, kept for that border, Just me */
function KeepForBorder({ tripId, country, onKept, quiet }: { tripId: string; country: string; onKept?: (id: string) => void; quiet?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ kind: "reading" | "kept" | "error"; text: string } | null>(null);
  const keep = async (file: File) => {
    setStatus({ kind: "reading", text: "Reading it…" });
    const r = await keepPaperFile(tripId, file, undefined, country);
    if ("error" in r) { setStatus({ kind: "error", text: r.error }); return; }
    setStatus({ kind: "kept", text: `Saved “${r.paper.title}” for immigration in ${country}. Only you see it.` });
    window.dispatchEvent(new Event(CHANGED));
    onKept?.(r.paper.id);
  };
  return (
    <div className="mt-2">
      <button onClick={() => input.current?.click()} disabled={status?.kind === "reading"}
        className={`min-h-[44px] px-4 rounded-xl text-[15px] disabled:opacity-60 ${quiet ? "bg-[#f0ebe3] text-[#514636]" : "bg-[#3a3128] text-white font-medium"}`}>
        {status?.kind === "reading" ? "Reading it…" : `Keep a paper for ${country}`}
      </button>
      {/* (an iPhone offers Take Photo, Photo Library and Choose File from this: a screenshot of a QR code, an e-visa PDF) */}
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" aria-hidden tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void keep(f); }} />
      {status && status.kind !== "reading" && <p role="status" className={`mt-1 text-sm ${status.kind === "error" ? "text-[#8a3a1a]" : "text-[#3f5a2a]"}`}>{status.text}</p>}
    </div>
  );
}

/** All of them, full screen: each to show, one more to keep, one to take off the list */
function BorderSheet({ tripId, border, copies, thumbs, offline, vault, onClose }: { tripId: string; border: Border; copies: BorderCopy[]; thumbs: Record<string, string>; offline: boolean; vault: VaultPaperRef[]; onClose: () => void }) {
  useBackToClose(true, onClose);
  const { showing, show, close, missing } = useShowing(tripId);
  const allMine = copies.every((c) => c.mine && c.share === "me") && (copies.length > 0 || vault.length > 0);
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#faf8f5] flex flex-col" role="dialog" aria-modal="true" aria-label={`Papers for immigration in ${border.country}`}>
      <div className="flex items-center justify-between gap-2 px-4 border-b border-[#e0d8cc]" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <h2 className="min-w-0 text-[17px] font-semibold text-[#3a3128] truncate">Papers for immigration in {border.country}</h2>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#3a3128]">Done</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 32px)" }}>
        <p className="text-sm text-[#514636] mt-3">{arrivalWords(border)}</p>
        {(copies.length > 0 || vault.length > 0) && (
          <ul className="mt-2 divide-y divide-[#e0d8cc]">
            {copies.map((c) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} big missing={missing === c.id} canTakeOff={!offline} />)}
            {vault.map((p) => <VaultLine key={p.id} tripId={tripId} paper={p} all={vault} offline={offline} big />)}
          </ul>
        )}
        <p className="text-[13px] text-[#6b5d4a] mt-3">
          {allMine ? "Only you see these. " : ""}
          {copies.length === 0 ? "" : vault.length > 0
            ? `This phone keeps its own copy of ${copies.length === 1 ? "the paper you kept, so it opens" : "the papers you kept, so they open"} with no signal.`
            : "This phone keeps its own copy, so they open with no signal."}
        </p>
        {offline
          ? <p className="text-[13px] text-[#6b5d4a] mt-2">No signal now: a paper can be added once there's signal.</p>
          : <KeepForBorder tripId={tripId} country={border.country} quiet={copies.length > 0} />}
      </div>
      {showing && <ShowFull s={showing} onClose={close} />}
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
export default function BorderPapers({ tripId, data, me, tz, date, className = "" }: { tripId: string; data: TripGuideData; me: string | null; tz: string; date?: string; className?: string }) {
  const borders = useMemo(() => bordersFor(data, me, tz), [data, me, tz]);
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
  const { copies, saving, offline } = useBorderCopies(tripId, near?.border.country ?? null);
  const thumbs = useThumbs(tripId, copies);
  const vault = useMyVaultPapers(tripId, !!near);
  const [open, setOpen] = useState(false);
  const { showing, show, close, missing } = useShowing(tripId);
  if (!near || copies === null) return null;
  const { border, phase } = near;
  const n = copies.length;
  // (the list opens once there's anything in it: a kept paper, or the passport in the vault)
  const canOpen = n > 0 || vault.length > 0;
  if (phase === "landing" && n > 0) {
    return (
      <section data-border-papers="landing" className={`rounded-xl bg-white border-2 border-[#3a3128] px-3 py-2 ${className}`} aria-label={`Papers for immigration in ${border.country}`}>
        <h3 className="text-[16px] font-semibold text-[#3a3128]">Papers for immigration in {border.country}</h3>
        <ul className="divide-y divide-[#e0d8cc]">
          {copies.map((c) => <PaperLine key={c.id} c={c} thumb={thumbs[c.id]} onShow={(x, w) => void show(x, w)} missing={missing === c.id} />)}
          {vault.map((p) => <VaultLine key={p.id} tripId={tripId} paper={p} all={vault} offline={offline} />)}
        </ul>
        <button onClick={() => setOpen(true)} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Add or change them</button>
        {open && <BorderSheet tripId={tripId} border={border} copies={copies} thumbs={thumbs} offline={offline} vault={vault} onClose={() => setOpen(false)} />}
        {showing && <ShowFull s={showing} onClose={close} />}
      </section>
    );
  }
  return (
    <section data-border-papers={phase} className={`rounded-lg bg-white/70 border border-[#e0d8cc] px-3 py-2 ${className}`} aria-label={`Papers for immigration in ${border.country}`}>
      <button onClick={() => (canOpen ? setOpen(true) : undefined)} disabled={!canOpen} className="block w-full text-left disabled:cursor-default">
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
            <button key={c.id} tabIndex={-1} onClick={() => setOpen(true)} className="w-10 h-[52px] rounded-md overflow-hidden border border-[#e0d8cc] bg-[#f0ebe3] flex items-center justify-center">
              {thumbs[c.id] ? <img src={thumbs[c.id]} alt="" className="w-full h-full object-cover" /> : <span className="text-[10px] text-[#6b5d4a]">{c.pdf ? "PDF" : "Photo"}</span>}
            </button>
          ))}
        </div>
      )}
      {n === 0 && (offline
        ? <p className="text-[13px] text-[#6b5d4a] mt-1">No signal now: papers can be added once there's signal.</p>
        : <KeepForBorder tripId={tripId} country={border.country} />)}
      {open && <BorderSheet tripId={tripId} border={border} copies={copies} thumbs={thumbs} offline={offline} vault={vault} onClose={() => setOpen(false)} />}
    </section>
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
  const near = useMemo(() => (data ? borderNow(bordersFor(data, me, data.trip.timeZone || "Asia/Tokyo")) : null), [data, me]);
  const { copies, offline } = useBorderCopies(tripId, near?.border.country ?? null);
  const thumbs = useThumbs(tripId, copies);
  const vault = useMyVaultPapers(tripId, !!near);
  const [open, setOpen] = useState(false);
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
      {open && <BorderSheet tripId={tripId} border={near.border} copies={copies} thumbs={thumbs} offline={offline} vault={vault} onClose={() => setOpen(false)} />}
    </div>
  );
}
