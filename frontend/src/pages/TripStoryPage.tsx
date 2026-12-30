/**
 * The trip's story, so far (Oct 15 2026). The March page counted "experiences", which the trip with Larisa's Guide
 * never had, so it called every day "A free day" and the trip "0 things done" — and Next links here at the trip's end.
 * Now it's the days lived, city by city: each day as her plan had it (Wander's summary, her stops with their photos),
 * the four's own words from Notes kept exactly, and a way to play the day again. No AI writing here: the summaries Ken
 * wants from his notes, with his photos beside them, are pages/SummaryPage.tsx (Batch 259).
 *
 * Whose notes: your own, all of them; someone else's only when they shared it with the trip and haven't said no to
 * trip stories; never Scout's own answers kept in Notes.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useToast } from "../contexts/ToastContext";
import { guideData, planRefused, PLAN_ARRIVED, type TripGuideData, type GuideItem } from "../lib/guideData";
import { daySummaries } from "../lib/daySummaries";
import { placePhotoUrl, type PlaceHit } from "../lib/placePhotos";
import type { TripNote } from "../lib/tripNotes";
import { useCityBandPhoto } from "../components/CityArrival";
import { useAuth } from "../contexts/AuthContext";
import { voiceFor, clock as clock12 } from "../lib/guideDisplay";
import { photosOf, PHOTOS_CHANGED, useShowable, type TripPhoto } from "../lib/tripPhotos";
import { PhotoViewer } from "../components/DayPhotos";
import PlaceGallery, { type GalleryStop } from "../components/PlaceGallery";
import CityBandStrip, { bandCaption } from "../components/CityBandStrip";
import BandCaption from "../components/BandCaption";
import { cityGalleryStops } from "../lib/cityGallery";
import { tripCountryOf, cityInTrip } from "../lib/cityColors";
import { isPlanTrip } from "../lib/planTrip";
import { planStoryStops } from "../lib/planRowPhotos";

const japanToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
const ymd = (d: string | null | undefined) => String(d || "").slice(0, 10);
const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

type Stop = { id: string; title: string; hit: PlaceHit | null };
type StoryDay = { date: string; cityId: string | null; summary: string | null; stops: Stop[]; planCount: number; notes: TripNote[];
  /** her plan's lines in her words, for a day whose stops have no photos */
  planTitles: string[];
  /** her Itinerary tab's line for a day without a detailed plan */
  itinerary: string[] };

/** A city's days, under its own photo (the one behind its day band) */
function CitySection({ name, cityId, days, children, places }: { name: string; cityId: string | null; days: number; children: React.ReactNode;
  /** the places planned in this city that the phone already holds: a swipe on from its photo, full screen (Dec 3 2026) */
  places?: () => GalleryStop[] }) {
  const photo = useCityBandPhoto(cityId, !!cityId);
  // (the cover swipes where it sits and opens full screen on a tap: components/CityBandStrip; its caption names the
  // photo in view)
  const [frame, setFrame] = useState<GalleryStop | null>(null);
  const opens = !!photo?.src && !!cityId;
  const cap = photo ? bandCaption(photo, frame) : null;
  return (
    <section className="mb-10">
      <div data-story-cover className={`relative overflow-hidden rounded-2xl min-h-[132px] mb-4 bg-[#e9e0d2] flex items-end${opens ? " cursor-pointer" : ""}`}>
        {opens
          ? <CityBandStrip key={cityId!} city={{ id: cityId!, name }} photo={photo!} places={places} onFrame={setFrame} dots="top" />
          : photo?.src && <img src={photo.src} alt="" className="absolute inset-0 w-full h-full object-cover motion-safe:animate-[fadeIn_.6s_ease-out]" />}
        <div className="absolute inset-0 pointer-events-none" style={{ background: photo?.src ? "linear-gradient(180deg, rgba(24,16,8,.15) 0%, rgba(24,16,8,.65) 100%)" : "none" }} />
        <div className={`relative w-full px-4 pb-2.5 pointer-events-none ${photo?.src ? "text-white [text-shadow:0_1px_4px_rgba(0,0,0,.5)]" : "text-[#3a3128]"}`}>
          <h2 className="text-2xl font-light leading-tight">{name}</h2>
          <p className="text-[13px] opacity-90">{days} day{days === 1 ? "" : "s"}</p>
          {/* The photo's caption on its own row under the city's words, as on Home's band and the day page's (Batch 232r
              round two: laid over the photo, it was one cut line beside the city's words; components/BandCaption) */}
          {!!cityId && <BandCaption place={photo?.src ? (cap?.place && cap.place.length > 34 ? cap.place.split(",")[0] : cap?.place) : null} credit={photo?.src ? cap?.credit : null} />}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function TripStoryPage() {
  const navigate = useNavigate();
  const myName = useAuth().user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [places, setPlaces] = useState<{ query: string; line: string; hit: PlaceHit | null }[]>([]);
  const [notes, setNotes] = useState<TripNote[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  // (the plan refused with no copy on the phone: Home's sentence, and the story gathers by itself when the plan comes.
  // The lead's addition B to Batch 232q: it said "needs a moment of signal" to a person who had signal)
  const [waitingFor, setWaitingFor] = useState<string | null>(null);
  // your photos and the ones shared, every day — each day leads with them (Oct 15: "Value, delight. Not gimmicks")
  const [listedPhotos, setPhotos] = useState<TripPhoto[]>([]);
  const photos = useShowable(listedPhotos);
  const [viewing, setViewing] = useState<{ date: string; at: number } | null>(null);
  // a day's strip of place photos, tapped: those places full screen, opening on the one tapped (Dec 3 2026)
  const [strip, setStrip] = useState<{ date: string; at: number } | null>(null);

  useEffect(() => {
    let live = true;
    let failedFor: string | null = null;
    const gather = async () => {
      let tid0: string | null = null;
      try {
        let id: string | null = null;
        try { id = localStorage.getItem("wander:last-trip-id"); } catch { /* none */ }
        if (!id) id = (await api.get<{ id?: string } | null>("/trips/active"))?.id || null;
        if (!id) { if (live) setState("none"); return; }
        const tid = id;
        tid0 = tid;
        const [d, s, p, n] = await Promise.all([
          guideData(tid),
          daySummaries(tid).catch(() => ({} as Record<string, string>)),
          api.get<{ places: { query: string; line: string; hit: PlaceHit | null }[] }>("/place-photos/known").catch(() => ({ places: [] })),
          // (the server decides whose notes a story may show — routes/tripNotes /story)
          api.get<TripNote[]>(`/trip-notes/trip/${tid}/story`).catch(() => [] as TripNote[]),
        ]);
        if (!live) return;
        setData(d); setSummaries(s || {}); setPlaces(p?.places || []); setNotes(Array.isArray(n) ? n : []);        try { setMe(JSON.parse(localStorage.getItem("wander_me") || "null")?.travelerId || null); } catch { /* none */ }
        setWaitingFor(null);
        setState("ready");
      } catch {
        if (!live) return;
        failedFor = tid0;
        setWaitingFor(tid0 && planRefused(tid0) ? tid0 : null);
        setState("none");
      }
    };
    const arrived = (e: Event) => {
      if (!failedFor || (e as CustomEvent<{ tripId: string }>).detail?.tripId !== failedFor) return;
      failedFor = null;
      gather();
    };
    gather();
    window.addEventListener(PLAN_ARRIVED, arrived);
    return () => { live = false; window.removeEventListener(PLAN_ARRIVED, arrived); };
  }, []);

  // (the day's photos, and again when someone adds or shares one)
  const tripIdOf = data?.trip.id;
  useEffect(() => {
    if (!tripIdOf) return;
    let live = true;
    const shots = () => photosOf(tripIdOf, null).then((r) => { if (live && r) setPhotos(r.photos); });
    shots();
    window.addEventListener(PHOTOS_CHANGED, shots);
    return () => { live = false; window.removeEventListener(PHOTOS_CHANGED, shots); };
  }, [tripIdOf]);
  const today = japanToday();
  const story = useMemo(() => {
    if (!data) return null;
    const first = ymd(data.trip.startDate), last = ymd(data.trip.endDate);
    const until = last && today > last ? last : today;
    const lived = data.days.map((d) => ({ ...d, date: ymd(d.date) })).filter((d) => d.date >= first && d.date <= until).sort((a, b) => a.date.localeCompare(b.date));
    // her stop's photo: the place Wander found for that line (by her words; her tab's stop name rides along)
    const hitFor = (b: GuideItem) => places.find((x) => x.line === b.title || x.line.startsWith(`${b.title} (her tab names the stop:`))?.hit || null;
    const shown = notes.filter((n) => n.source !== "scout-answer");
    const days: StoryDay[] = lived.map((d) => {
      const plan = data.items.filter((i) => i.kind === "block" && ymd(i.date) === d.date).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      const seen = new Set<string>();
      // (a plan trip has no lines of her plan: its day's places, each once, by the plan's own words; Dec 3 2026)
      const stops: Stop[] = isPlanTrip(data.trip.id) ? planStoryStops(data, d.date, places) : plan.map((b) => ({ id: b.id, title: b.title.replace(/^./, (c) => c.toUpperCase()), hit: hitFor(b) }))
        .filter((s) => s.hit && !seen.has(s.hit.id) && seen.add(s.hit.id));
      // (a plan whose stops have no photos is still her plan: its lines, in her words — not "a day without a plan")
      const planTitles = plan.map((b) => b.title.replace(/^./, (c) => c.toUpperCase())).filter((t) => t.length > 2);
      // (her Itinerary's lines, timed ones too, by the clock — tourist72: Oct 9's 8:45 AM Karatsu tour was left out)
      const itinerary = plan.length ? [] : data.items
        .filter((i) => ymd(i.date) === d.date && /itinerary/i.test(i.source) && !["deadline", "weather", "stop", "block"].includes(i.kind) && !/^see above\b/i.test(i.title))
        .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"))
        .map((i) => `${i.time ? `${clock12(i.time)} · ` : ""}${i.title}`).slice(0, 4);
      return {
        date: d.date, cityId: d.cityId || null, summary: summaries[d.date] || null, stops, planCount: plan.length, planTitles, itinerary,
        notes: shown.filter((n) => ymd(n.dayDate) === d.date).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      };
    });
    // city by city, in the order they were lived
    const sections: { cityId: string | null; name: string; days: StoryDay[] }[] = [];
    for (const day of days) {
      const last = sections[sections.length - 1];
      if (last && last.cityId === day.cityId) last.days.push(day);
      else sections.push({ cityId: day.cityId, name: data.trip.cities?.find((c) => c.id === day.cityId)?.name || "On the way", days: [day] });
    }
    // (the trip's country's cities — "6 cities" counted San Francisco; and no count of photos as "stops": tourist72)
    // (a trip built from a plan goes to several countries: every city counts, and no one country is named)
    const plan = isPlanTrip(data.trip.id);
    const country = plan ? null : tripCountryOf(data.trip.cities || []);
    const cities = new Set(days.map((d) => d.cityId).filter((id) => { const c = data.trip.cities?.find((x) => x.id === id); return !!c && cityInTrip(c, data.trip.cities || [], plan); })).size;
    return { sections, days, first, last, over: !!last && today > last, cities, country, notes: days.reduce((n, d) => n + d.notes.length, 0) };
  }, [data, summaries, places, notes, me, today]);

  if (state === "loading") return <div className="min-h-screen flex items-center justify-center text-[#6b5d4a] bg-[#faf8f5]">Gathering your story…</div>;
  // (and a way back in the page, as Today's waiting screen has: only the bar led back; reader-16, Batch 232r)
  // (underlined, as Wander's other links in a page are, "Directions in Maps" among them: in plain grey it did not look
  // like something to tap. Batch 232r round two)
  if ((!data || !story) && waitingFor) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf8f5] px-6 text-center" data-plan-waiting>
      <p className="text-base text-[#3a3128] mb-5">Your plan hasn't reached this phone yet, and Wander keeps trying.</p>
      <button onClick={() => navigate("/")} className="inline-flex items-center min-h-[44px] px-5 text-sm text-[#514636] underline underline-offset-2" data-plan-waiting-back>Back to the trip</button>
    </div>
  );
  if (!data || !story) return <div className="min-h-screen flex items-center justify-center text-[#6b5d4a] bg-[#faf8f5] px-6 text-center">Your trip's story needs a moment of signal to gather.</div>;

  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"));
  // ("Larisa's plan" — "Your plan" to Larisa)
  const v = voiceFor(myName);
  return (
    <div className="min-h-screen bg-[#faf8f5] pb-24">
      <header className="relative bg-[#3a3128] text-white px-5 pb-8 text-center" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)" }}>
        <button type="button" onClick={back} className="absolute left-3 min-h-[44px] px-2 text-white/75 text-sm" style={{ top: "calc(env(safe-area-inset-top, 0px) + 4px)" }}>‹ Back</button>
        {/* (Batch 221: every photo of the trip on one page, once there is one) */}
        {photos.length > 0 && <button type="button" data-all-photos onClick={() => navigate("/photos")} className="absolute right-3 min-h-[44px] px-2 text-white/85 text-sm underline underline-offset-2" style={{ top: "calc(env(safe-area-inset-top, 0px) + 4px)" }}>All photos ›</button>}
        <p className="text-[12px] uppercase tracking-[.16em] text-white/60 mt-9">{story.over ? "The story of the trip" : "The story so far"}</p>
        {/* (the trip's own name, for everyone: the story holds every day lived, the days before the reader joined and
            after they left too, so their own countries over it would be a wrong heading. Batch 162's walk) */}
        <h1 className="text-[28px] font-light mt-1 leading-tight">{data.trip.name}</h1>
        {story.first && story.last && <p className="text-sm text-white/65 mt-1">{shortDay(story.first)} – {shortDay(story.last)}</p>}
        {/* (tourist73: "with yours" was wrong once others' shared notes show, and read "your plan, with yours" to Larisa) */}
        {story.days.length > 0 && (
          <p className="text-[12px] text-white/55 mt-3">Each day as Scout sums up {v.ownersPlan}, and notes as their writers wrote them</p>
        )}
        {story.days.length > 0 && (
          <p className="text-sm text-white/85 mt-2">
            {story.days.length} day{story.days.length === 1 ? "" : "s"}{story.cities ? ` · ${story.cities} ${story.cities === 1 ? "city" : "cities"}${story.country ? ` in ${story.country}` : ""}` : ""}{story.notes ? ` · ${story.notes} note${story.notes === 1 ? "" : "s"}` : ""}
          </p>
        )}
      </header>

      <main className="max-w-xl mx-auto px-4 pt-6">
        {story.days.length === 0 && (
          <p className="text-center text-sm text-[#6b5d4a] py-12">{story.first ? `The story starts on ${longDay(story.first)}.` : "The story starts with the trip's first day."}</p>
        )}
        {story.sections.map((sec, si) => (
          <CitySection key={`${sec.cityId}-${si}`} name={sec.name} cityId={sec.cityId} days={sec.days.length} places={sec.cityId ? () => cityGalleryStops(data, myName, sec.cityId!) : undefined}>
            {sec.days.map((d) => (
              <article key={d.date} className="mb-6 pl-4 border-l-2 border-[#e0d8cc]">
                <h3 className="text-[15px] font-medium text-[#3a3128]">{longDay(d.date)}</h3>
                {(() => {
                  // the day's own photos lead it: the first large, the rest beside it — a tap for them all, full screen
                  const day = photos.filter((x) => x.dayDate === d.date);
                  if (!day.length) return null;
                  return (
                    <div className="mt-2">
                      <button type="button" onClick={() => setViewing({ date: d.date, at: 0 })} aria-label={`${day[0].mine ? "Your" : `${day[0].authorName}'s`} photo${day[0].mine && !day[0].shared ? ", just for you" : ""}${day.length > 1 ? `, and ${day.length - 1} more from the day` : ""}`} className="relative block w-full rounded-xl overflow-hidden bg-[#2a241e]"
                        style={{ aspectRatio: `${Math.max(3 / 4, Math.min(16 / 9, day[0].width && day[0].height ? day[0].width / day[0].height : 4 / 3))}` }}>
                        {/* (whole, never cropped — a tall photo lost 40% in a 3:4 box; tourist77 — over a soft blur of itself) */}
                        <img src={day[0].thumbUrl} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60" />
                        <img src={day[0].url} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-contain" />
                        <span className="absolute left-2 bottom-2 text-[11px] text-white bg-black/45 rounded px-1.5 py-0.5">{day[0].mine ? (day[0].shared ? "You" : "You · just you") : day[0].authorName}</span>
                      </button>
                      {/* (its own words under it — user-andy2: the caption showed only after a tap) */}
                      {day[0].caption && <p className="text-[14px] text-[#514636] mt-1.5 italic">{day[0].caption}</p>}
                      {day.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto mt-2 pb-1 -mr-4 pr-4">
                          {day.slice(1).map((x, i) => (
                            <button key={x.id} type="button" onClick={() => setViewing({ date: d.date, at: i + 1 })} aria-label={`${x.mine ? "Your" : `${x.authorName}'s`} photo${x.mine && !x.shared ? ", just for you" : ""}`} className="relative shrink-0 w-[84px] h-[84px] rounded-lg overflow-hidden bg-[#efe8dc]">
                              <img src={x.thumbUrl} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { const tile = e.currentTarget.parentElement; if (tile) tile.style.display = "none"; }} />
                              {x.mine && !x.shared && <span className="absolute left-1 bottom-1 text-[10px] text-white bg-black/45 rounded px-1">just you</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
                {d.summary && <p className="text-[15px] leading-relaxed text-[#3a3128] mt-1">{v.say(d.summary)}</p>}
                {d.stops.length > 0 && (
                  <div className="flex gap-2.5 overflow-x-auto mt-3 pb-1 -mr-4 pr-4">
                    {d.stops.map((s, k) => (
                      <button key={s.id} type="button" data-story-stop onClick={() => setStrip({ date: d.date, at: k })} aria-label={`Photos of ${s.title}`} className="shrink-0 w-[132px] text-left">
                        <img src={placePhotoUrl(s.hit!, 0, true)} alt="" loading="lazy" className="w-[132px] h-[96px] rounded-lg object-cover bg-[#efe8dc]" />
                        <span className="block text-[12px] text-[#514636] mt-1 leading-snug line-clamp-2">{s.title}</span>
                      </button>
                    ))}
                  </div>
                )}
                {!d.stops.length && d.planTitles.length > 0 && (
                  <p className="text-[14px] text-[#514636] mt-1.5">{v.OwnersPlan}: {d.planTitles.slice(0, 5).join(" · ")}{d.planTitles.length > 5 ? ` · and ${d.planTitles.length - 5} more` : ""}</p>
                )}
                {!d.summary && !d.planTitles.length && (d.itinerary.length
                  ? <div className="mt-1"><p className="text-[12px] text-[#6b5d4a]">{v.plan ? "In the plan" : `In ${v.her} Itinerary`}</p>{d.itinerary.map((t) => <p key={t} className="text-[14px] text-[#514636]">{t}</p>)}</div>
                  : !d.stops.length && <p className="text-[14px] text-[#6b5d4a] mt-1">{v.plan ? "Nothing detailed in the plan for this day yet." : `A day without a detailed plan in ${v.herGuide}.`}</p>)}
                {d.notes.map((n) => (
                  <blockquote key={n.id} className="mt-3 rounded-xl bg-white border border-[#e0d8cc] px-3.5 py-2.5">
                    <p className="text-[15px] text-[#3a3128] whitespace-pre-line [overflow-wrap:anywhere]">{n.text}</p>
                    {/* (your own private note says so — user-julie2, Oct 16: "Did my private note just go into everyone's
                        story?" It shows only in yours, as your private photos do) */}
                    <footer className="text-xs text-[#6b5d4a] mt-1">{n.mine || n.travelerId === me ? ((n as { visibility?: string }).visibility === "trip" ? "You" : "You · just you") : n.authorName} ·{new Date(n.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Tokyo" })}</footer>
                  </blockquote>
                ))}
                <div className="flex gap-4 mt-2">
                  {d.planCount >= 2 && <button type="button" onClick={() => navigate(`/day/${d.date}#play-${d.date}`)} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">▶ Play the day</button>}
                  <button type="button" onClick={() => navigate(`/day/${d.date}`)} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Open the day ›</button>
                </div>
              </article>
            ))}
          </CitySection>
        ))}
        {story.over && <LearningPrompt tripId={data.trip.id} />}
      </main>
      {viewing && <PhotoViewer photos={photos.filter((x) => x.dayDate === viewing.date)} start={viewing.at} onClose={() => setViewing(null)} />}
      {(() => {
        const stops: GalleryStop[] = strip ? (story.days.find((d) => d.date === strip.date)?.stops || []).map((s) => ({ hit: s.hit!, title: s.title, time: longDay(strip.date), map: null })) : [];
        return strip && stops.length > 0 ? <PlaceGallery stops={stops} startStop={strip.at} hit={stops[0].hit} title={stops[0].title} time={null} map={null} onClose={() => setStrip(null)} /> : null;
      })()}
    </div>
  );
}

function LearningPrompt({ tripId }: { tripId: string }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function saveLearning() {
    if (!text.trim()) return;
    setSaving(true);
    try {
      await api.post("/learnings", { tripId, content: text.trim(), source: "dedicated", visibility: "group" });
      setSaved(true);
      showToast("Thanks — that'll help next time");
    } catch {
      showToast("That didn't save. Try again?", "error");
    } finally {
      setSaving(false);
    }
  }

  if (saved) return <p className="mt-8 mb-4 text-center text-sm text-[#6b5d4a]">Noted — that'll come in handy next time</p>;
  return (
    <div className="mt-8 mb-4 p-4 bg-[#f0ece5] rounded-xl">
      <p className="text-sm font-medium text-[#3a3128] mb-2">Anything you'd do differently?</p>
      <p className="text-xs text-[#6b5d4a] mb-3">Skip a place, change the order, pack something different — anything future-you should know.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Next time I'd..." rows={3}
        className="w-full px-3 py-2 rounded-lg border border-[#e0d8cc] bg-white text-[16px] text-[#3a3128] placeholder-[#c8bba8] focus:outline-none focus:ring-2 focus:ring-[#a89880] resize-y" />
      <button onClick={saveLearning} disabled={saving || !text.trim()}
        className="mt-2 min-h-[44px] px-4 rounded-lg bg-[#514636] text-white text-sm font-medium hover:bg-[#3a3128] disabled:opacity-40 transition-colors">
        {saving ? "Saving..." : "Save this learning"}
      </button>
    </div>
  );
}
