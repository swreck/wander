/**
 * Photos (Batch 221, Dec 2026): every photo this person may see on the trip, by day, newest day first.
 * Ken (Dec 18 2026): "Make sharing a flexible feature: one, all, or select in a way similar to iPhone photo app selection
 * from all available photos", and "yes to andy and Julie". Ken (Dec 19 2026): "It's not intended to be a full album, but
 * it is intended to allow sharing. I might want to download other people's photos that are made visible to me into my
 * own photo library. I want to look with joy at what someone else posted about their trip".
 *
 * A traveler sees their own photos and everyone's shared ones; "Select" chooses many of their own to share with the trip
 * or keep just for them, and others' shared photos to save to their Photos. Someone following from home sees what Ken
 * and Larisa shared, and nothing to change. Each day opens with its first photo across the width, the rest three
 * across; a tap opens the full-screen viewer, whose swipe carries on from one day into the next.
 * Rules: lib/photosPage (pure, tested). The select bar is this page's one fixed element (rules/engineering.md, iPhone).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useFollowing } from "../contexts/AuthContext";
import { shareMany, deletePhotos, photoFile, sheetTakes, toShareSheet, markSeen, PHOTOS_CHANGED, type TripPhoto } from "../lib/tripPhotos";
import { byDay, pageOrder, canSave, tileMark, chosenWords, doneWords, barState, alreadyWords, dayHeading, mineOfDay, firstName, deleteChoice, deletedWords } from "../lib/photosPage";
import { eveningCount } from "../lib/photoNews";
import { PhotoViewer } from "../components/DayPhotos";
import { ReactionPill } from "../components/PhotoTalk";
import { useTripPhotos, useCityOfDay, useSeenFromHome, useTripClock, answerEvening, lastTripId } from "../components/PhotoBits";
import CollageMaker from "../components/CollageMaker";
import { collageOffer, dayCollageShown, dayCandidates, dayPicks, takenOrder, DAY_LINK } from "../lib/collage";

const NO_SIGNAL = "That didn't go through. Try again when you have signal.";
const SAVE_MANY_HINT = "Open each photo, then touch and hold it and choose Save to Photos.";

export default function PhotosPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const following = useFollowing();
  const [tripId, setTripId] = useState<string | null>(lastTripId);
  useEffect(() => {
    if (tripId) return;
    let live = true;
    api.get<{ id?: string } | null>("/trips/active").then((r) => { if (live && r?.id) setTripId(r.id); }).catch(() => { /* no signal: the page says so */ });
    return () => { live = false; };
  }, [tripId]);
  const { photos: listedPhotos, answered, listed } = useTripPhotos(tripId);
  // (Batch 248: photos deleted from the select bar leave the grid at once, before the list is read again)
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const photos = useMemo(() => (gone.size ? listedPhotos.filter((p) => !gone.has(p.id)) : listedPhotos), [listedPhotos, gone]);
  const cityOf = useCityOfDay(tripId);
  const homeLine = useSeenFromHome(tripId);
  const groups = useMemo(() => byDay(photos), [photos]);
  const order = useMemo(() => pageOrder(groups), [groups]);
  const [selecting, setSelecting] = useState(false);
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [viewing, setViewing] = useState<string | null>(null);
  const [busy, setBusy] = useState<"share" | "keep" | "save" | "delete" | null>(null);
  // (brief: a line that goes after about four seconds even while Select stays open, as after deleting some of a mixed
  // choice)
  const [said, setSaid] = useState<{ words: string; bad?: boolean; brief?: boolean } | null>(null);
  // (Batch 248: "Delete" on the count line asks in the bar first; nothing goes until "Delete for good")
  const [asking, setAsking] = useState(false);
  const files = useRef(new Map<string, File>());
  const fromHome = !!following;
  const hasMine = photos.some((p) => p.mine);
  const state = barState(photos, chosen);
  const already = alreadyWords(state);
  // (Batch 247: the collage screen, on the photos chosen in Select, or on Wander's picks for a day ("This day as a
  // collage", `top` its top pick))
  const [collage, setCollage] = useState<{ ids: string[]; top?: string } | null>(null);
  const offer = collageOffer(chosen.size, fromHome);
  const del = deleteChoice(photos, chosen, fromHome);
  // (the question shows only while it still matches: none of one's own chosen, no question)
  const askingNow = asking && selecting && del.shows;

  // (a photo that left the list — taken back, deleted — leaves the choice too)
  useEffect(() => {
    setChosen((c) => { const here = new Set(photos.map((p) => p.id)); const n = new Set([...c].filter((id) => here.has(id))); return n.size === c.size ? c : n; });
  }, [photos]);
  // (no own photo left: nothing to choose)
  useEffect(() => { if (selecting && !hasMine && !photos.some(canSave)) setSelecting(false); }, [selecting, hasMine, photos]);
  // (the line after Share or Keep stays about four seconds; a line that says something went wrong stays until the next try)
  useEffect(() => { if (!said || said.bad || (selecting && !said.brief)) return; const t = setTimeout(() => setSaid(null), 4000); return () => clearTimeout(t); }, [said, selecting]);
  // (someone else's photo, once chosen, is fetched as a file, so "Save" hands it straight to the share sheet in the tap)
  const othersKey = state.others.join("|");
  useEffect(() => {
    for (const id of state.others) {
      if (files.current.has(id)) continue;
      const p = photos.find((x) => x.id === id);
      if (p) photoFile(p).then((f) => { if (f) files.current.set(id, f); });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [othersKey]);
  // (Batch 222: opening Photos is what "new" on Home's row counts from; Wander stamps it. ?open=<id> opens that photo,
  // from Home's "On your photos", which also counts as having read what is new on one's own. Someone following from
  // home keeps no such mark)
  const clock = useTripClock(tripId);
  const openId = params.get("open");
  const fromNews = params.get("news") === "1";
  useEffect(() => {
    if (!tripId || fromHome) return;
    markSeen(tripId, "photos");
    if (fromNews) markSeen(tripId, "news");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, fromHome]);
  const opened = useRef(false);
  useEffect(() => {
    if (!openId || opened.current || !photos.some((p) => p.id === openId)) return;
    opened.current = true;
    setViewing(openId);
  }, [openId, photos]);
  // (?choose=evening, from the evening line: select mode with today's own just-yours photos already chosen. Nothing is
  // shared until "Share with the trip")
  const evening = params.get("choose") === "evening";
  const eveningDay = params.get("day") === "today" ? clock.today : params.get("day");
  const chose = useRef(false);
  useEffect(() => {
    if (!evening || chose.current || fromHome || !eveningDay || !answered) return;
    const ids = eveningCount(photos, eveningDay).ids;
    chose.current = true;
    if (!ids.length) return;
    setSelecting(true);
    setChosen(new Set(ids));
  }, [evening, eveningDay, photos, answered, fromHome]);
  // /photos?day=YYYY-MM-DD opens at that day. Others' photos arrive a moment later and push the days below them down, so
  // the page keeps the day at its top until the person scrolls it themselves.
  const wantDay = params.get("day") === "today" ? clock.today : params.get("day");
  const held = useRef<"holding" | "let-go">("holding");
  useEffect(() => {
    if (!wantDay) return;
    const letGo = () => { held.current = "let-go"; };
    window.addEventListener("touchstart", letGo, { passive: true });
    window.addEventListener("wheel", letGo, { passive: true });
    const t = setTimeout(letGo, 4000);
    return () => { window.removeEventListener("touchstart", letGo); window.removeEventListener("wheel", letGo); clearTimeout(t); };
  }, [wantDay]);
  useEffect(() => {
    if (!wantDay || held.current !== "holding") return;
    document.querySelector(`[data-photos-day="${wantDay}"]`)?.scrollIntoView({ block: "start" });
  }, [wantDay, groups]);

  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"));
  // (Batch 248: a change to the choice takes the bar back from the question, which no longer matches; while the photos
  // are being deleted the choice holds still)
  const toggle = (p: TripPhoto) => {
    if ((!p.mine && !canSave(p)) || busy === "delete") return;
    setSaid(null);
    setAsking(false);
    setChosen((c) => { const n = new Set(c); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; });
  };
  const chooseMany = (ids: string[], on: boolean) => { if (busy === "delete") return; setSaid(null); setAsking(false); setChosen((c) => { const n = new Set(c); for (const id of ids) if (on) n.add(id); else n.delete(id); return n; }); };
  const startSelecting = () => { setSaid(null); setAsking(false); setChosen(new Set()); setSelecting(true); };
  const stopSelecting = () => { setSelecting(false); setAsking(false); setChosen(new Set()); setSaid(null); };
  // (Batch 248, "Delete for good": each of one's own chosen photos, by the route the viewer's delete uses. Those gone leave
  // the grid and the choice at once; someone else's chosen photo stays chosen, and so does one that didn't go through,
  // ready for another try. Nothing left chosen: Select closes, as after Share, and the line stays about four seconds)
  const deleteChosen = async () => {
    if (busy || !del.own.length) return;
    setBusy("delete");
    const r = await deletePhotos(del.own);
    setBusy(null);
    setAsking(false);
    if (r.gone.length) setGone((g) => new Set([...g, ...r.gone]));
    const left = new Set([...chosen].filter((id) => !r.gone.includes(id)));
    setChosen(left);
    if (!left.size) setSelecting(false);
    const w = deletedWords(r.gone.length, r.failed.length);
    setSaid(w ? { words: w.words, bad: w.bad, brief: !w.bad } : null);
  };
  const act = async (shared: boolean) => {
    if (!tripId || busy) return;
    setBusy(shared ? "share" : "keep");
    setSaid(null);
    const r = await shareMany(tripId, state.mine, shared);
    setBusy(null);
    if (!r) { setSaid({ words: NO_SIGNAL, bad: true }); return; }
    // (shared from the evening line: that is the answer for today, so it doesn't ask again about the ones kept back)
    if (shared && evening && eveningDay && r.changed > 0) answerEvening(eveningDay, "shared");
    setSelecting(false);
    setChosen(new Set());
    setSaid(r.changed > 0 ? { words: doneWords(r.changed, shared) } : null);
  };
  const saveChosen = async () => {
    if (busy) return;
    setSaid(null);
    const ids = state.others;
    let ready = ids.map((id) => files.current.get(id)).filter((f): f is File => !!f);
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") { setSaid({ words: SAVE_MANY_HINT }); return; }
    if (ready.length < ids.length) {
      setBusy("save");
      const got = await Promise.all(ids.map(async (id) => files.current.get(id) || (await photoFile(photos.find((x) => x.id === id)!))));
      setBusy(null);
      got.forEach((f, i) => { if (f) files.current.set(ids[i], f); });
      ready = got.filter((f): f is File => !!f);
      if (ready.length < ids.length) { setSaid({ words: NO_SIGNAL, bad: true }); return; }
    }
    if (!sheetTakes(ready)) { setSaid({ words: SAVE_MANY_HINT }); return; }
    const r = await toShareSheet(ready);
    if (r === "shared") stopSelecting();
    else if (r === "blocked") setSaid({ words: `Ready. Tap Save ${ready.length === 1 ? "it" : "them"} again.` });
    else if (r === "failed") setSaid({ words: SAVE_MANY_HINT });
  };

  // (Batch 247. Saved: the collage is one of this person's own photos now; Select closes and the viewer opens on it once
  // the list holds it. The collage screen's Back step comes off first, so it never takes the viewer's with it)
  const collaged = (id: string | null) => {
    let done = false;
    const open = () => { if (done) return; done = true; window.removeEventListener("popstate", open); if (id) setViewing(id); };
    window.addEventListener("popstate", open);
    setTimeout(open, 600);
    setCollage(null);
    stopSelecting();
  };
  // ("Choose the photos myself", on the day's collage: Select, with Wander's picks already chosen)
  const chooseFromPicks = (ids: string[]) => { setCollage(null); setSaid(null); setSelecting(true); setChosen(new Set(ids)); };
  const collagePhotos = collage ? photos.filter((p) => collage.ids.includes(p.id)).sort(takenOrder) : [];

  const title = fromHome ? `Photos from ${following!.they}` : "Photos";
  const barUp = selecting || !!said;
  // (the page's foot is the bar's own height, measured, so the last photos scroll just clear of it whatever the bar
  // holds, the question included, and no further: Wander's 57 pt bottom bar, the bar, and a 12 pt gap. Batch 248 brings
  // this over from Batch 247's later work, which was never deployed)
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barH, setBarH] = useState(0);
  useEffect(() => {
    const el = barRef.current;
    if (!barUp || !el) { setBarH(0); return; }
    const ro = new ResizeObserver(() => setBarH(Math.ceil(el.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [barUp]);
  // (said only once the server has answered with none: others' photos show only once their picture has come, so an
  // empty grid a moment before is not "none")
  const empty = answered && listed === 0;

  // (a function, not a component: one made inside the page would be a new kind on each render, and every picture would
  // load again at each tap)
  const tile = (p: TripPhoto, hero?: boolean) => {
    const on = chosen.has(p.id);
    const choosable = p.mine || canSave(p);
    const mark = tileMark(p);
    // (the day's first photo: whole, never cropped, in a box from square to wide; a tall one sits in the square over a
    // soft blur of itself, so a day never opens with a photo taller than the screen)
    const ratio = Math.max(1, Math.min(16 / 9, p.width && p.height ? p.width / p.height : 4 / 3));
    return (
      <button key={p.id} type="button" data-photo-tile={p.id} data-mine={p.mine ? "1" : "0"} data-chosen={on ? "1" : "0"}
        onClick={() => (selecting ? toggle(p) : setViewing(p.id))}
        aria-pressed={selecting && choosable ? on : undefined}
        aria-label={`${p.mine ? "Your photo" : `${firstName(p.authorName)}'s photo`}${p.mine && !p.shared ? ", just for you" : ""}`}
        className={`relative block w-full overflow-hidden bg-[#2a241e] ${hero ? "rounded-xl" : "aspect-square rounded-[3px]"}`}
        style={hero ? { aspectRatio: `${ratio}` } : undefined}>
        {hero && <img src={p.thumbUrl} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60" />}
        <img src={hero ? p.url : p.thumbUrl} alt="" loading="lazy" className={`absolute inset-0 w-full h-full ${hero ? "object-contain" : "object-cover"}`}
          onError={(e) => { const tile = e.currentTarget.parentElement; if (tile) tile.style.display = "none"; window.dispatchEvent(new Event(PHOTOS_CHANGED)); }} />
        {/* (a chosen photo: a light veil and the filled check, as the iPhone's Photos marks it) */}
        {selecting && on && <span aria-hidden className="absolute inset-0 bg-white/25" />}
        {mark && <span className="absolute left-1.5 bottom-1.5 text-[11px] leading-none text-white bg-black/50 rounded px-1.5 py-1">{mark}</span>}
        {/* (Batch 222: what people reacted, at the upper right, as Messages stacks them on a bubble) */}
        {p.shared && <ReactionPill reactions={p.reactions} />}
        {selecting && choosable && (
          <span data-check={on ? "on" : "off"} aria-hidden className={`absolute right-1.5 bottom-1.5 w-[22px] h-[22px] rounded-full flex items-center justify-center ${on ? "bg-[#2f6fde] border-2 border-white" : "border-2 border-white/90 bg-black/15"}`}>
            {on && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#faf8f5]" style={{ paddingBottom: barUp ? (barH ? `calc(env(safe-area-inset-bottom, 0px) + ${barH + 69}px)` : 220) : 112 }}>
      {/* (the row of controls stays at the top while the page scrolls, as in the iPhone's Photos) */}
      <div className="sticky top-0 z-30 bg-[#faf8f5]/95 backdrop-blur-sm px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="max-w-xl mx-auto flex items-center justify-between min-h-[48px]">
          {selecting
            ? <button type="button" data-photos-cancel disabled={busy === "delete"} onClick={stopSelecting} className="min-h-[44px] px-2 text-[15px] text-[#514636] disabled:opacity-35">Cancel</button>
            : <button type="button" onClick={back} className="min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>}
          {selecting
            ? hasMine && <button type="button" data-photos-select-all onClick={() => chooseMany(photos.filter((p) => p.mine).map((p) => p.id), !state.allMine)} className="min-h-[44px] px-2 text-[15px] font-medium text-[#514636]">{state.allMine ? "Select none" : "Select all"}</button>
            : !fromHome && hasMine && <button type="button" data-photos-select onClick={startSelecting} className="min-h-[44px] px-3 text-[15px] font-medium text-[#514636]">Select</button>}
        </div>
      </div>
      <main className="max-w-xl mx-auto px-4">
        <h1 className="text-[28px] font-light text-[#3a3128] leading-tight mt-1">{title}</h1>
        {selecting && <p data-photos-choose-line className="text-[14px] text-[#6b5d4a] mt-1">Choose your own to share or keep, and anyone's to save.</p>}
        {empty && <p data-photos-empty className="text-[15px] text-[#514636] mt-6">{fromHome ? `${following!.they} haven't shared photos yet.` : "No photos yet. Add them from a day's page."}</p>}
        {!photos.length && !answered && !listed && <p className="text-[14px] text-[#6b5d4a] mt-6" aria-live="polite">Gathering the photos…</p>}
        {groups.map((g) => {
          const mineHere = mineOfDay(photos, g.date);
          const allHere = mineHere.length > 0 && mineHere.every((id) => chosen.has(id));
          const [first, ...rest] = g.photos;
          return (
            <section key={g.date} data-photos-day={g.date} className="mt-6 scroll-mt-[60px]">
              <div className="flex items-center justify-between gap-3 mb-2 min-h-[32px]">
                <h2 className="min-w-0 text-[15px] font-medium text-[#3a3128]">{dayHeading(g.date, cityOf(g.date))}</h2>
                {selecting && mineHere.length > 0 && (
                  <button type="button" data-photos-select-day onClick={() => chooseMany(mineHere, !allHere)} className="min-h-[44px] shrink-0 text-[14px] text-[#514636] underline underline-offset-2">{allHere ? "Unselect this day" : "Select this day"}</button>
                )}
                {/* (Batch 247: the day's collage, made for this person: a quiet link, never a badge or a notice. Ken, Dec 19:
                    "a quick Easter egg you can enjoy and ignore") */}
                {tripId && dayCollageShown({ count: dayCandidates(photos, g.date).length, date: g.date, today: clock.today, hour: clock.hour, selecting, following: fromHome }) && (
                  <button type="button" data-day-collage={g.date} onClick={() => { const pk = dayPicks(photos, g.date); if (pk) setCollage({ ids: pk.ids, top: pk.top }); }}
                    className="min-h-[44px] shrink-0 text-[13px] text-[#514636] underline underline-offset-2 decoration-[#c8bba8]">{DAY_LINK}</button>
                )}
              </div>
              {tile(first, true)}
              {rest.length > 0 && (
                <div className="grid grid-cols-3 gap-[3px] mt-[3px]">
                  {rest.map((p) => tile(p))}
                </div>
              )}
            </section>
          );
        })}
      </main>

      {/* The select bar: one fixed element, above Wander's bottom bar (its 56 pt row and 1 pt edge, over the safe area).
          After Share, Keep or Delete it holds the line that says what happened, for about four seconds. */}
      {barUp && (
        <div data-photos-bar ref={barRef} className="fixed inset-x-0 z-40 px-3" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 57px)" }}>
          <div className="max-w-xl mx-auto rounded-2xl bg-white/95 backdrop-blur border border-[#e0d8cc] shadow-[0_4px_18px_rgba(58,49,40,.16)] px-3.5 py-2.5">
            {selecting && askingNow ? (
              // (Batch 248: the question, in place of the bar's lines and buttons. The two buttons are the share buttons'
              // size, and their words are the viewer's own pair, so the app says it one way)
              <div data-photos-confirm>
                <p data-photos-question className="text-[14px] text-[#3a3128]">{del.question}</p>
                <div className="flex gap-2 mt-2">
                  <button type="button" data-photos-dont-delete disabled={busy === "delete"} onClick={() => setAsking(false)}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#c8bba8] text-[#3a3128] text-[14px] font-medium disabled:opacity-60">Don't delete</button>
                  <button type="button" data-photos-delete-for-good disabled={!!busy} onClick={deleteChosen}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#8a3a1a] text-white text-[14px] font-medium disabled:opacity-60">{busy === "delete" ? "Deleting…" : "Delete for good"}</button>
                </div>
              </div>
            ) : selecting ? (
              <>
                {/* (Batch 248: "Delete" at the count line's right end, away from "Share with the trip", in the light screens'
                    muted red; only while one's own photo is chosen. Its 44 pt tap height reaches into the padding above
                    and the gap below, never onto the buttons) */}
                <div className="flex items-center justify-between gap-3">
                  <p data-photos-count className="text-[14px] text-[#3a3128]">{chosenWords(chosen.size)}</p>
                  {del.shows && (
                    <button type="button" data-photos-delete disabled={!!busy} onClick={() => { setSaid(null); setAsking(true); }}
                      className="-my-2 min-h-[44px] shrink-0 px-1 text-[14px] text-[#8a3a1a] underline underline-offset-2 disabled:opacity-35">Delete</button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {(state.mine.length > 0 || state.saveCount === 0) && (
                    <>
                      <button type="button" data-photos-share disabled={!state.canShare || !!busy} onClick={() => act(true)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#514636] text-white text-[14px] font-medium disabled:opacity-35">{busy === "share" ? "Sharing…" : "Share with the trip"}</button>
                      <button type="button" data-photos-keep disabled={!state.canKeep || !!busy} onClick={() => act(false)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#c8bba8] text-[#3a3128] text-[14px] font-medium disabled:opacity-35">{busy === "keep" ? "Keeping…" : "Keep just for me"}</button>
                    </>
                  )}
                  {/* (Batch 247: saving and the collage side by side on one row, as the two share buttons above them, so
                      the bar stays low; when only one shows it takes the whole row. Both show only for 2 to 9 chosen, so
                      "Save 9 to my Photos" is the longest the words get) */}
                  {(state.saveCount > 0 || offer.button) && (
                    <div data-photos-bar-row="save" className="basis-full flex gap-2">
                      {state.saveCount > 0 && (
                        <button type="button" data-photos-save disabled={!!busy} onClick={saveChosen}
                          className="flex-1 min-w-0 min-h-[44px] px-2 rounded-xl border border-[#c8bba8] text-[#3a3128] text-[14px] font-medium whitespace-nowrap disabled:opacity-35">{busy === "save" ? "Getting the photos…" : `Save ${state.saveCount} to my Photos`}</button>
                      )}
                      {/* (Batch 247: 2 to 9 chosen, their own or anyone's shared) */}
                      {offer.button && (
                        <button type="button" data-photos-collage disabled={!!busy} onClick={() => setCollage({ ids: [...chosen] })}
                          className="flex-1 min-w-0 min-h-[44px] px-2 rounded-xl border border-[#c8bba8] text-[#3a3128] text-[14px] font-medium whitespace-nowrap flex items-center justify-center gap-2 disabled:opacity-35">
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0"><rect x="1" y="1" width="8.5" height="14" rx="1.5" fill="#8a7b66" /><rect x="11" y="1" width="4" height="6.5" rx="1.2" fill="#8a7b66" /><rect x="11" y="8.5" width="4" height="6.5" rx="1.2" fill="#8a7b66" /></svg>
                          Make a collage
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {offer.line && <p data-photos-collage-line className="text-[12px] text-[#6b5d4a] mt-1.5">{offer.line}</p>}
                {already && !said && <p data-photos-already className="text-[12px] text-[#6b5d4a] mt-1.5">{already}</p>}
                {homeLine && state.mine.length > 0 && <p data-home-line className="text-[12px] text-[#6b5d4a] mt-1.5">{homeLine}</p>}
                {said && <p role="status" data-photos-said={said.bad ? "bad" : "ok"} className={`text-[13px] mt-1.5 ${said.bad ? "text-[#8a3a1a]" : "text-[#514636]"}`}>{said.words}</p>}
              </>
            ) : said && (
              <p role="status" data-photos-said={said.bad ? "bad" : "ok"} className={`text-[14px] py-1 ${said.bad ? "text-[#8a3a1a]" : "text-[#4a6a3a]"}`}>{said.words}</p>
            )}
          </div>
        </div>
      )}

      {viewing && order.some((p) => p.id === viewing) && (
        <PhotoViewer photos={order} start={Math.max(0, order.findIndex((p) => p.id === viewing))} onClose={() => setViewing(null)}
          dayLine={(p) => dayHeading(p.dayDate, cityOf(p.dayDate))} homeLine={homeLine} />
      )}
      {collage && tripId && collagePhotos.length >= 2 && (
        <CollageMaker tripId={tripId} photos={collagePhotos} top={collage.top} cityOf={cityOf}
          onCancel={() => setCollage(null)} onSaved={collaged}
          onChooseMyself={collage.top ? () => chooseFromPicks(collage.ids) : undefined} />
      )}
    </div>
  );
}
