/**
 * Budget on a trip whose payers are families (Ken, Nov 16 2026: "dollars as the common unit, the three families as
 * payers, shared costs split per person", "plus a currency pop-up on entering and viewing an expense, at recent rates").
 * The spec is trip-data/december-plan/family-budget-spec.md. Every number comes from the server
 * (backend/src/services/familyExpenses.ts); the phone only converts what is being typed ("About …") and divides that
 * ("about $… each"). Japan's couples' Budget is MoneyPage.tsx and stays as it is; this page borrows its cards.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import useBackToClose from "../hooks/useBackToClose";
import useDragToClose from "../hooks/useDragToClose";
import { useAuth } from "../contexts/AuthContext";
import { addPayment, changePayment, removePayment, putBackPayment, keepKeyFor, letGoOfKeep, readReceiptPhoto, attachReceiptPhoto, MONEY_KEPT_LATE, type FamilyLedger, type FamilyItem, type ReceiptPhoto } from "../lib/expenses";
import { convert, money, rateWords, perDollarWords, MONEY_NAMES, type Currency, type Foreign } from "../lib/rates";
import { moneyOnDay, padClear, padFold, padNewMoney, padPaid, padStart, padText } from "../lib/convertPad";
import PayNextBadge, { familyColor, SHARED_BLUE, CHECK_RED } from "../components/PayNextBadge";
import MoneyPad, { Grabber, Segments, type Pad, type PadRow } from "../components/MoneyPad";
import { Card, ReceiptView, HistorySheet } from "./MoneyPage";
import { savedGuideData } from "../lib/guideData";
import { ownTrip } from "../lib/cityFor";
import { START_SIMPLE } from "../lib/startSimple";
import { payNextFamilies, tiedEvenTo } from "../lib/payNext";
import { forByDefault, landingLine, countThemWords } from "../lib/landsLater";

const shortDay = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }) : "");
const first = (s: string) => s.trim().split(/\s+/)[0].toLowerCase();
const usd = (n: number) => money(n, "USD");
/** Budget's link at its foot and the sheet it opens, on the new Home (Batch 241 D2: it read "Log") */
const EVERY_CHANGE_LINK = "See every change";
const EVERY_CHANGE_TITLE = "Every change";
/** "A", "A and B", "A, B and C" */
const andJoin = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);
const openTripId = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
/** An answer about a trip that's no longer the open one changes nothing (spec §11.3, as the bar's badge does) */
const stillOpen = (tripId: string) => (openTripId() || tripId) === tripId;
/** The name this phone keeps, as plain words ("Ken"), for before the sign-in has answered */
const storedName = () => { try { return localStorage.getItem("wander_user") || ""; } catch { return ""; } };
/**
 * The moneys this person meets: those of their own days (Batch 162, Dec 9 2026; Ken, Dec 8: "only countries the person
 * visits"). A family home before Japan is offered no "Japan" and shown no yen. `narrowed` is false, and the moneys are the
 * trip's, when their days aren't known, are the whole trip, or hold no money at all.
 */
type OwnMoney = { monies: Foreign[]; narrowed: boolean };
function ownMoney(tripId: string, me: string, f: FamilyLedger): OwnMoney {
  const met = (days: FamilyLedger["days"]) => [...new Set(days.map((x) => x.money).filter((m): m is Foreign => !!m))];
  const own = ownTrip(savedGuideData(tripId), me)?.dates;
  const mine = own ? met(f.days.filter((d) => d.date >= own.from && d.date <= own.to)) : [];
  return mine.length ? { monies: mine, narrowed: true } : { monies: met(f.days), narrowed: false };
}
/** All four monies, in the order the trip meets them, dollars last */
const FOUR: Currency[] = ["VND", "KHR", "JPY", "USD"];
/** The three that aren't dollars, and each one's country as the entry sheet's chips name it (as Convert's do) */
const THREE: Foreign[] = ["VND", "KHR", "JPY"];
const COUNTRY_OF: Record<Foreign, string> = { VND: "Vietnam", KHR: "Cambodia", JPY: "Japan" };
/** A family's colour as words on white (the entry sheet, the list). The orange as text measured 3.2 to 1 on white (WCAG asks
 *  4.5), so its words are a darker orange of the same hue, 4.8 to 1; its fills, white words on orange, stay as they are */
const ORANGE_WORDS = "#b35a17";
const familyInk = (index: number) => { const c = familyColor(index); return c.toLowerCase() === "#e07020" ? ORANGE_WORDS : c; };
/** The Log's clock in words, for the trip's own zone ("Times are Vietnam time."); any other zone says nothing */
const ZONE_WORDS: Record<string, string> = { "Asia/Ho_Chi_Minh": "Vietnam time", "Asia/Phnom_Penh": "Cambodia time", "Asia/Tokyo": "Japan time" };

/** The page's frame, as Japan's: ‹ Back, the small "Budget", the heading block, then the page */
function Frame({ head, children }: { head: React.ReactNode; children?: React.ReactNode }) {
  const navigate = useNavigate();
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"));
  return (
    <div data-family-budget className="min-h-screen bg-[#faf8f5] pb-28">
      <header className="pb-6 bg-gradient-to-b from-[#e7efe3] to-[#faf8f5]" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)" }}>
        <div className="max-w-xl mx-auto px-4">
          <button type="button" onClick={back} className="min-h-[44px] min-w-[44px] pr-2 text-sm text-[#514636]">‹ Back</button>
          <p className="text-[12px] uppercase tracking-[.14em] text-[#5b6b52] mt-1">Budget</p>
          {head}
        </div>
      </header>
      {children}
    </div>
  );
}

const H1 = "text-[32px] font-light text-[#2f3a2a] leading-tight mt-0.5";
const UNDER = "text-[14px] text-[#514636] mt-1";

/** A trip built from a plan whose families aren't in yet: nothing can be kept */
export function BudgetNotSetUp() {
  return (
    <Frame head={
      <div data-budget-heading>
        <h1 className={H1}>Not set up yet</h1>
        <p className={UNDER}>Budget opens once this trip's families are in.</p>
      </div>
    } />
  );
}

export default function FamilyBudget({ tripId, family }: { tripId: string; family: FamilyLedger }) {
  const me = useAuth().user?.displayName || storedName();
  // (the page's copy: a newer answer is taken only while this trip is still the open one)
  const [f, setF] = useState(family);
  useEffect(() => { if (stillOpen(tripId)) setF(family); }, [tripId, family]);
  // what was just done, said beside "+ Add entry" — and, just after a removal, "Put it back"
  const [kept, setKept] = useState<{ said: string; putBack?: string } | null>(null);
  const [backErr, setBackErr] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ id: string | null } | null>(null);
  // the payment whose money pop-up is open
  const [popup, setPopup] = useState<string | null>(null);
  const [history, setHistory] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  // the row someone else kept whose "who can change it" line is showing
  const [notYours, setNotYours] = useState<string | null>(null);
  const saidRow = useRef<HTMLDivElement>(null);
  useEffect(() => { if (kept?.putBack) saidRow.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [kept]);
  useEffect(() => {
    const late = (e: Event) => setKept({ said: `Saved after all: ${(e as CustomEvent<string>).detail}` });
    window.addEventListener(MONEY_KEPT_LATE, late);
    return () => window.removeEventListener(MONEY_KEPT_LATE, late);
  }, []);
  useEffect(() => { if (!kept) return; const t = setTimeout(() => setKept(null), kept.putBack ? 12000 : 8000); return () => clearTimeout(t); }, [kept]);
  const putBack = async (id: string, said: string) => {
    setBackErr(null);
    const err = await putBackPayment(tripId, id);
    if (!stillOpen(tripId)) return;
    if (err) { setBackErr(err); return; }
    setKept({ said });
  };

  const colorOf = (party: string) => familyColor(f.parties.indexOf(party));
  const nothing = !f.items.length;
  const nobody = f.items.filter((x) => x.forNobody);
  const popupItem = popup ? f.items.find((x) => x.id === popup) || null : null;
  // What would make the families even, one sentence for each family that would pay (to one family, or to two: "A would
  // pay B $21.36 and C $16.24.")
  const nextOnes = payNextFamilies(f);
  // (Batch 241, the lead: the tie is said once. The headline "A or B" is the tie; the line on what each has paid against
  // its share went. Families that would each pay one family just what they are behind: ONE line, with the amount once,
  // "To be even now, each would pay C & D $34.51." Families that would pay different families: one line each)
  const tiedTo = tiedEvenTo(f, nextOnes);
  const tiedAmount = tiedTo ? f.even.find((e) => e.from === nextOnes[0])?.usd ?? null : null;
  const evenLines = [
    ...(tiedTo && tiedAmount !== null ? [`each would pay ${tiedTo} ${usd(tiedAmount)}.`] : []),
    ...[...new Set(f.even.map((e) => e.from))].filter((from) => !(tiedTo && nextOnes.includes(from))).map((from) =>
      `${from} would pay ${f.even.filter((e) => e.from === from).map((e) => `${e.to} ${usd(e.usd)}`).join(" and ")}.`),
  ];
  // Why no one is named to pay next: the first later day on which people of two families are abroad (the count only
  // grows on someone's first day abroad, so that day is always one of those), or the one family here now
  const familiesOn = (d: string) => new Set(f.people.filter((p) => p.abroadFrom.slice(0, 10) <= d && d <= p.abroadTo.slice(0, 10)).map((p) => p.party)).size;
  const together = f.here.length < 2
    ? [...new Set(f.people.map((p) => p.abroadFrom.slice(0, 10)))].filter((d) => d > f.today).sort().find((d) => familiesOn(d) >= 2) ?? null
    : null;
  // (a reader whose own first day is later is told their own day: two people who join after Dec 20 read about Dec 20,
  // a day they are still at home; Batch 157, Dec 8 2026)
  const myFirst = f.people.find((p) => first(p.name) === first(me))?.abroadFrom.slice(0, 10) ?? null;
  const fromLine = !together ? null
    : myFirst && myFirst > together && familiesOn(myFirst) >= 2 ? `Scout names who pays next from ${shortDay(myFirst)}, when you join the trip.`
    : `Scout names who pays next from ${shortDay(together)}, when the families are traveling together.`;
  const whyNoNext = fromLine ?? (f.here.length === 1 ? `Only ${f.here[0]}'s family is on the trip now, so no one pays next.` : null);
  // The example for Scout follows the day's money, from the same value the entry sheet's first row uses (Nov 29 2026):
  // dong (or before the trip), dollars in Cambodia where they're used most, yen in Japan
  // (…and only a money of this person's own days: no yen for someone home before Japan; Batch 162)
  const own = ownMoney(tripId, me, f);
  const dayMoney = moneyOnDay(f.days, f.today, f.today, new Date().getHours());
  const hintMoney: Foreign = (dayMoney && own.monies.includes(dayMoney) ? dayMoney : null) ?? [...own.monies, ...THREE][0];
  const hintPaid = hintMoney === "KHR" ? "$20" : hintMoney === "JPY" ? "4,000 yen" : "400,000 dong";
  // Every entry by its day, newest day first; on one day, the last kept first
  const byDay = [...f.items].sort((a, b) => (b.dayDate || "").localeCompare(a.dayDate || "") || b.createdAt.localeCompare(a.createdAt));

  // Who pays next leads, and what makes the families even (Ken, Oct 16: "people do not want to be reminded how much
  // they've paid")
  const head = (
    <div data-budget-heading>
      {nothing ? (
        <>
          {/* (Batch 241 D1: "kept" was an odd word for "added") */}
          <h1 className={H1}>{START_SIMPLE ? "No payments added yet." : "Nothing kept yet"}</h1>
          {/* (Ken, Dec 3 2026: "The top of the budget page should be true. and express what is possible… every cost is split
              among the whole group, unless you tap "Not everyone?"". The split is among the people on the trip that day, so a
              person who joins later owes nothing for a dinner before they came; the words keep that, and name the way out) */}
          <p className={UNDER}>When someone pays for the group, add it here. Each cost is split per person among everyone on the trip that day. If it was for fewer people, tap “Not everyone?” as you add it. Budget counts in US dollars.</p>
          {fromLine && <p data-why-no-next className={UNDER}>{fromLine}</p>}
        </>
      ) : f.next ? (
        <>
          <p className="text-[15px] text-[#514636] mt-1">Who pays next</p>
          {/* (two or more even with each other: each is named, "A or B", and a line says either can pay next. Batch 232r PART
              TWO, the lead's ruling; lib/payNext) */}
          <h1 data-pays-next className="text-[32px] font-light text-[#2f3a2a] leading-tight flex flex-wrap items-center gap-x-2 gap-y-1">
            {nextOnes.map((p, i) => (
              <span key={p} className="contents">
                {/* ("or" goes with the family after it, so a line never ends on it: Batch 239, reader C's "Ken & Larisa or") */}
                <span className="inline-flex items-center gap-2 min-w-0">
                  {i > 0 && i === nextOnes.length - 1 && <span data-pays-next-or>or</span>}
                  <PayNextBadge party={p} color={colorOf(p)} />
                  <span className="min-w-0">{p}{i < nextOnes.length - 2 ? "," : ""}</span>
                </span>
              </span>
            ))}
          </h1>
          {evenLines.map((l) => <p key={l} className={UNDER}>To be even now, {l}</p>)}
        </>
      ) : f.settled ? (
        <h1 className={H1}>You're even</h1>
      ) : (
        <>
          <h1 className={H1}>To be even</h1>
          {evenLines.map((l) => <p key={l} className={UNDER}>{l}</p>)}
          {whyNoNext && <p data-why-no-next className={UNDER}>{whyNoNext}</p>}
        </>
      )}
    </div>
  );

  return (
    <Frame head={<>
      {head}
      {/* A payment nobody was on the trip for counts for the family that paid it alone: probably a wrong day */}
      {nobody.length > 0 && (
        <section data-nobody-box className="mt-3 rounded-xl border px-3 py-1.5" style={{ borderColor: CHECK_RED, background: "#fbefeb" }} aria-label="Payments no one was on the trip for">
          <ul className="divide-y divide-[#f0d8cf]">
            {nobody.map((x) => {
              const words = `${x.what || "A payment"} · ${money(x.amount, x.currency as Currency)}: no one was on the trip that day, so it counts for ${x.party} alone.`;
              return (
                <li key={x.id}>
                  {x.mayRemove
                    ? <button type="button" onClick={() => setSheet({ id: x.id })} className="w-full text-left min-h-[44px] py-1.5 text-[14px] text-[#3a3128]">{words} <span className="font-medium underline underline-offset-2" style={{ color: CHECK_RED }}>Tap to say who it was for.</span></button>
                    : <p className="py-1.5 text-[14px] text-[#3a3128]">{words}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>}>
      <main className="px-4 max-w-xl mx-auto flex flex-col gap-5">
        {/* (what was just done wraps in the room beside the button, so the list below doesn't jump as it comes and goes:
            a row reached for just then would be missed) */}
        <div ref={saidRow} className="flex items-center gap-3 scroll-mt-4">
          <button type="button" onClick={() => setSheet({ id: null })} className="shrink-0 min-h-[48px] px-6 rounded-xl bg-[#514636] text-white text-[15px] font-medium">{START_SIMPLE ? "+ Add a payment" : "+ Add entry"}</button>
          {kept && <span className={`min-w-0 flex-1 text-[13px] leading-[1.3] ${/^Removed/.test(kept.said) ? "text-[#514636]" : "text-[#4a6a3a]"}`} role="status">{/^Removed/.test(kept.said) ? "" : "✓ "}{kept.said}</span>}
          {kept?.putBack && <button type="button" onClick={() => putBack(kept.putBack!, kept.said.replace(/^Removed/, "Put back"))} className="shrink-0 min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Put it back</button>}
        </div>
        {backErr && <p className="text-sm text-[#8a3a1a] -mt-3" role="alert">{backErr}</p>}
        {nothing && <p className="text-[12px] text-[#8a7d68] -mt-2">Or tell Scout: “We paid {hintPaid} for lunch.”</p>}

        {!nothing && (
          <section aria-label="Payments kept">
            <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a] mb-2">Every entry</h2>
            <ul className="bg-white rounded-2xl border border-[#e0d8cc] divide-y divide-[#f0ebe3]">
              {byDay.map((x) => {
                const paid = money(x.amount, x.currency as Currency);
                const red = x.forNobody || !!x.notCounted;
                const allPeople = x.forNames.length === f.people.length && f.people.every((p) => x.forNames.includes(p.name));
                const whoFor = x.notCounted ? "Not counted: Wander can't tell which family paid."
                  : x.forNobody ? "No one was on the trip that day."
                  : x.everyone ? `everyone on the trip that day (${x.forNames.length})`
                  : allPeople ? `everyone on the trip (${x.forNames.length})`
                  : `for ${x.forNames.join(", ")}`;
                return (
                  <li key={x.id} data-entry-row={x.id} className="relative" style={red ? { background: "#fbefeb", boxShadow: `inset 3px 0 0 ${CHECK_RED}` } : undefined}>
                    {/* The whole row opens it to change; the amount is its own button above the row's, never inside it */}
                    {x.mayRemove ? (
                      <button type="button" onClick={() => setSheet({ id: x.id })} aria-label={`Change ${x.party}'s ${paid}${x.what ? `, ${x.what}` : ""}`}
                        className="absolute inset-0 w-full flex items-center justify-end pr-3 active:bg-[#f5f0ea]">
                        <span aria-hidden className="text-xl leading-none text-[#a89880]">›</span>
                      </button>
                    ) : (
                      // (one someone else kept: a tap says who can change it, with no "›")
                      <button type="button" onClick={() => setNotYours((o) => (o === x.id ? null : x.id))} aria-expanded={notYours === x.id}
                        aria-label={`${x.party}'s ${paid}${x.what ? `, ${x.what}` : ""}, added by ${x.addedByName}`}
                        className="absolute inset-0 w-full active:bg-[#f5f0ea]" />
                    )}
                    <div className="relative pointer-events-none pl-4 pr-8 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 text-[15px] text-[#3a3128]"><PayNextBadge party={x.party} color={colorOf(x.party)} className="mr-1.5 -mt-0.5" /><span className="font-medium" style={{ color: familyInk(f.parties.indexOf(x.party)) }}>{x.party}</span>{x.what ? ` · ${x.what}` : ""}</p>
                        <button type="button" data-entry-amount={x.id} onClick={() => setPopup(x.id)} aria-label={`${paid}, in dollars and the trip's other money`}
                          className="pointer-events-auto shrink-0 -my-[11px] min-h-[44px] min-w-[44px] text-right text-[15px] text-[#3a3128] whitespace-nowrap underline decoration-dotted underline-offset-4">{paid}</button>
                      </div>
                      <p className="text-[13px] mt-0.5 text-[#514636]">
                        {/* (its dollars, unless it was paid in dollars: the amount beside it says that already) */}
                        {x.usd !== null && x.currency !== "USD" && `${usd(x.usd)} · `}
                        <span className={red ? "font-medium" : ""} style={{ color: red ? CHECK_RED : x.everyone || allPeople ? SHARED_BLUE : undefined }}>{whoFor}</span>
                      </p>
                      {/* ("kept by you" read as private: who added it to the Budget, Batch 232r PART TWO, Q9) */}
                      <p className="text-xs text-[#6b5d4a] mt-0.5">{shortDay(x.dayDate)} · {x.paidByName ? `paid by ${x.paidByName} · ` : ""}added by {first(x.addedByName) === first(me) ? "you" : x.addedByName}</p>
                      {/* (its receipt, for everyone to see — the Budget is shared) */}
                      {x.hasReceipt && (
                        <button type="button" onClick={() => setViewing(x.id)} className="pointer-events-auto -mb-2 min-h-[44px] text-[13px] text-[#514636] underline underline-offset-2">Receipt</button>
                      )}
                      {!x.mayRemove && notYours === x.id && (
                        <p data-not-yours className="text-[13px] text-[#6b5d4a] mt-1">{x.addedByName} added this one. Ask {x.addedByName} if it needs changing.</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <div className="flex justify-end">
          {/* (Batch 241 D2: "Log" was a word a traveler wouldn't know here. It opens every payment added, changed, taken off
              or put back, by whom and when, where one taken off can be put back) */}
          <button type="button" onClick={() => setHistory(true)} className="min-h-[44px] min-w-[44px] px-1 text-[13px] text-[#6b5d4a] underline underline-offset-2">{START_SIMPLE ? EVERY_CHANGE_LINK : "Log"}</button>
        </div>
      </main>
      {sheet && <EntrySheet key={sheet.id || "new"} tripId={tripId} f={f} own={own} item={sheet.id ? f.items.find((x) => x.id === sheet.id) || null : null}
        onClose={(said, removedId) => { setSheet(null); if (said) setKept({ said, ...(removedId ? { putBack: removedId } : {}) }); }} />}
      {popupItem && <MoneyPopup f={f} own={own} x={popupItem} onClose={() => setPopup(null)} />}
      {history && <HistorySheet tripId={tripId} zone={f.zone} zoneWords={ZONE_WORDS[f.zone]} onClose={() => setHistory(false)} {...(START_SIMPLE ? { title: EVERY_CHANGE_TITLE } : {})} />}
      {viewing && <ReceiptView tripId={tripId} id={viewing} onClose={() => setViewing(null)} />}
    </Frame>
  );
}

/** A tap on an amount: what it is in dollars at the rate it was kept with, about what in the trip's other money, and
 *  each family's part (spec §6) */
function MoneyPopup({ f, own, x, onClose }: { f: FamilyLedger; own: OwnMoney; x: FamilyItem; onClose: () => void }) {
  const c = x.currency as Currency;
  // (the rate printed is the row's own kept rate, the way the rate line prints any rate)
  const rate = c === "USD" || !x.rate ? ""
    : x.rateDate ? ` (${rateWords(c, { ...f.rates, [c]: { rate: x.rate, asOf: x.rateDate, approx: false } })})`
    : ` (${perDollarWords(c, x.rate)}, the rate when it was kept)`;
  // its dollars in each of the other monies this person meets (`ownMoney`), never back into the one it was paid in
  const others = own.monies.filter((m) => m !== c);
  const about = x.usd === null ? [] : others.flatMap((m) => { const n = convert(x.usd!, "USD", m, f.rates); return n === null ? [] : [money(n, m)]; });
  const parts = Object.entries(x.shares).filter(([, v]) => v > 0);
  return (
    <Card label="What it comes to" onClose={onClose} mark="data-money-popup">
      <p className="text-[14px] text-[#6b5d4a]">{x.what || "A payment"} · {x.party}</p>
      <p className="text-[30px] font-light text-[#2f3a2a] leading-tight -mt-2">{money(x.amount, c)}</p>
      {x.notCounted || x.usd === null
        ? <p className="text-[14px] font-medium" style={{ color: CHECK_RED }}>Not counted: Wander can't tell which family paid.</p>
        : (
          <>
            <p className="text-[15px] text-[#3a3128]">Budget counts it as {usd(x.usd)}{rate}</p>
            {about.length > 0 && <p className="text-[14px] text-[#514636]">That's about {andJoin(about)} at a recent rate.</p>}
            {parts.length > 0 && <p className="text-[14px] text-[#514636]">Each family's part: {parts.map(([p, v]) => `${p} ${usd(v)}`).join(" · ")}</p>}
          </>
        )}
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="min-h-[44px] min-w-[44px] px-3 text-[15px] font-semibold text-[#514636]">Done</button>
      </div>
    </Card>
  );
}

/** A new entry, or one kept already: who paid, how much in which money, what for, who it's for, which day — and, for
 *  one kept already, Remove (spec §5) */
function EntrySheet({ tripId, f, own, item, onClose }: { tripId: string; f: FamilyLedger; own: OwnMoney; item: FamilyItem | null; onClose: (said?: string, removedId?: string) => void }) {
  const [paidBy, setPaidBy] = useState<string | null>(item ? item.party : f.mine);
  const startDay = item?.dayDate || f.today;

  // The day's money, and the row typed in on opening: the day's money (dollars in Cambodia, where they're used most, and
  // before the trip)
  const moneyOn = (d: string) => moneyOnDay(f.days, d, f.today, new Date().getHours());
  const openingOn = (d: string): Currency => { const m = moneyOn(d); return m && m !== "KHR" ? m : "USD"; };
  const openingRow = (d: string): PadRow => (openingOn(d) === "USD" ? "usd" : "local");
  // The trip's moneys that aren't dollars, in the order it meets them (any it never meets, after): the chips' order.
  // For someone whose own days are part of the trip, only the moneys of those days (`ownMoney`, Batch 162), and the
  // money a kept entry was paid in, whatever it is
  const keptIn: Foreign[] = item && item.currency !== "USD" ? [item.currency as Foreign] : [];
  const tripMonies: Foreign[] = [...new Set([...own.monies, ...(own.narrowed ? keptIn : THREE)])];
  // The first row's money on a day: the day's when it is one of those, else the first of them
  const firstRowOn = (d: string): Foreign => { const m = moneyOn(d); return m && tripMonies.includes(m) ? m : tripMonies[0]; };

  // How much, on Convert's own pad (components/MoneyPad.tsx; Ken, Nov 24: "expenses should use the same input panel to
  // breed familiarity"). The first row: a money that isn't dollars (a kept entry's own, else the day's); the second,
  // dollars. The money paid is the row the amount was typed in (the pad's `from`).
  const kept = item ? (item.currency as Currency) : null;
  const [local, setLocal] = useState<Foreign>(() => (kept && kept !== "USD" ? (kept as Foreign) : firstRowOn(startDay)));
  const [pad, setPad] = useState<Pad>(() => {
    if (!item || !kept) return padStart(openingRow(startDay));
    // (a kept entry: its amount in its rows, and the next key replaces it)
    const row: PadRow = kept === "USD" ? "usd" : "local";
    return { typing: row, from: row, text: padText(item.amount, kept), fresh: true };
  });
  // (a country chip tapped: the first row keeps that money when the day changes)
  const [chipChosen, setChipChosen] = useState(false);
  // The keys: up on a new entry, so a person types at once; folded on a kept one, its amount shown in the rows
  const [padOpen, setPadOpen] = useState(!item);
  const [what, setWhat] = useState(item?.what || "");
  const [day, setDay] = useState(startDay);
  const [dayOpen, setDayOpen] = useState(false);
  // Who it's for: null is everyone on the trip that day (the usual); else the people chosen
  const [forSome, setForSome] = useState<string[] | null>(item && !item.everyone ? item.forNames : null);
  // (Batch 239: "Count … too" was tapped: the plain "Everyone on the trip that day" again, the late lander in it)
  const [countLate, setCountLate] = useState(false);
  // A kept entry for everyone on the trip (a deposit before anyone travels) opens as it reads in the list, one blue
  // "Everyone on the trip (10)", its names folded until "Not everyone?" (a fresh review, Nov 24: opened to change the
  // amount, the ten names looked like some other split)
  const [namesOpen, setNamesOpen] = useState(() => !(item && !item.everyone && item.forNames.length === f.people.length && f.people.every((p) => item.forNames.includes(p.name))));
  // The keys come up: on a short phone (375×667) the last row of keys sat cut in half under the sheet's edge, so once
  // they have opened, they are brought into view (the keys' fold, never the keys inside it, which would scroll the fold)
  const padBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!padOpen) return;
    const t = setTimeout(() => padBox.current?.querySelector("[data-pad-fold]")?.scrollIntoView({ block: "nearest" }), 230);
    return () => clearTimeout(t);
  }, [padOpen]);
  // A photo of the receipt: Wander reads the total and what it was for; the photo goes with the payment
  const [receipt, setReceipt] = useState<{ photo: ReceiptPhoto; date: string | null } | null>(null);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const receiptInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // (a Keep with no answer for a while says so, and that waiting or Cancel are both safe, as Japan's)
  const [slow, setSlow] = useState(false);
  useEffect(() => { if (!busy) { setSlow(false); return; } const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, [busy]);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  // This Keep's one-time tag, as Japan's: Save again after no answer sends the same one, so a payment is never kept twice
  const keepKey = useRef<{ words: string; key: string } | null>(null);
  // Closed before Wander answered: this sheet never acts again
  const closed = useRef(false);
  const close = () => { closed.current = true; if (busy && keepKey.current) letGoOfKeep(keepKey.current.key); onClose(); };
  useEffect(() => { if (paidBy) setError((e) => (e === "Which family paid?" ? null : e)); }, [paidBy]);
  // (who it's for, or the day, changed: what was said about the last Keep no longer applies)
  useEffect(() => { setError((e) => (e === "Which family paid?" || e === "How much was it?" ? e : null)); }, [forSome, day]);
  // What the last photo filled in (the pad's text): a new photo, or Remove, replaces it; what the person typed stays
  const filled = useRef({ amount: "", what: "" });

  // The money paid and its amount: what was typed, in the row it was typed in. A tap on the other row alone changes
  // neither (the pad's rule: the amount stays until a key is pressed there).
  const rowMoney = (row: PadRow): Currency => (row === "local" ? local : "USD");
  const { amount: n, currency } = padPaid(pad, local);
  const valid = Number.isFinite(n) && n > 0;
  // Its dollars, from the trip's rates (the rate shown is the rate used)
  const dollars = !valid ? null : currency === "USD" ? n : convert(n, currency, "USD", f.rates);
  // Each row says which is paid: "Paid in Vietnamese dong" above "About, in US dollars". With no amount yet the other row
  // is the money's plain name ("About" over a zero says nothing)
  const rowLabel = (row: PadRow) => `${row === pad.from ? "Paid in " : valid ? "About, in " : ""}${MONEY_NAMES[rowMoney(row)]}`;
  // The keys fold away (Done, or "What for" taken): the pressed row goes back to the money paid, so a folded sheet always
  // has its dark-edged row on the money that will be saved
  const foldPad = () => { setPadOpen(false); setPad(padFold); };
  // Done, at the right of the rate's line: the keys fold (Save is in the sheet's top row, always in view; batch 115)
  const doneTyping = foldPad;
  // (the person chose the money: a chip, a tap on the other row, or an amount typed. Until then, a receipt's day decides it)
  const moneyChosen = chipChosen || pad.text !== "" || pad.typing !== openingRow(day) || local !== firstRowOn(day);
  // The day changed with nothing typed: the first row, and the row typed in, follow the new day (a chip tapped keeps its money)
  const changeDay = (d: string) => {
    setDay(d);
    if (pad.text === "" && !chipChosen) { setLocal(firstRowOn(d)); setPad(padStart(openingRow(d))); }
  };
  // Another country's money in the first row, as Convert does: dollars typed stay; an amount in the old money is cleared
  const chooseMoney = (m: Foreign) => {
    if (m === local) return;
    setLocal(m); setChipChosen(true);
    setPad(padNewMoney);
  };

  // Who's on the trip that day (both ends included, as the server counts), and who it's for
  const there = f.people.filter((p) => p.abroadFrom.slice(0, 10) <= day && day <= p.abroadTo.slice(0, 10));
  // A new entry on a day no one is travelling yet (a deposit before the trip): everyone on the trip shares it, said as
  // such and sent as the list of everyone. It follows the day: a day with people on the trip goes back to "that day"
  const noneYet = !item && forSome === null && !there.length;
  const everyoneNames = f.people.map((p) => p.name);
  // A new payment for today leaves out whoever the plan has landing later than now, said in one line with one tap to
  // count them (lib/landsLater; Batch 239: a 9 PM dinner was split with someone landing at 11:05 PM)
  const byDefault = !item && forSome === null && !noneYet && !countLate ? forByDefault(there.map((p) => p.name), f.landsLater, day, f.today) : { names: there.map((p) => p.name), late: [] };
  const late = byDefault.late;
  const forList = forSome ?? (noneYet ? everyoneNames : byDefault.names);
  const partyOf = (name: string) => f.people.find((p) => p.name === name)?.party;
  const ownOnly = !!paidBy && forList.length > 0 && forList.every((name) => partyOf(name) === paidBy);
  // "about $… each" is the dollar figure shown above, divided (spec §11.2)
  const each = dollars !== null && forList.length ? usd(dollars / forList.length) : null;
  const split = (k: number, everyone: boolean) => (k === 1 ? `For 1 person, about ${each}.` : everyone ? `Split ${k} ways, about ${each} each.` : `For ${k} people, about ${each} each.`);
  const forLine: { words: string; red?: boolean } | null = noneYet
    ? { words: `No one is traveling yet that day, so everyone on the trip shares it.${each ? ` ${split(everyoneNames.length, false)}` : ""}` }
    : forSome === null
    ? (!there.length ? { words: "No one is on the trip that day. Change the day, or choose who it's for.", red: true }
      : ownOnly ? { words: `Only ${paidBy}'s family is on the trip that day, so this changes nothing between families.` }
      : each ? { words: split(forList.length, true) } : null)
    : (ownOnly ? { words: `That's all ${paidBy}'s own, so there's nothing to share.` }
      : each && forSome.length ? { words: split(forSome.length, false) } : null);
  // (Batch 241 D4: with the keys up, "Split 9 ways, about $10.22 each." sat half under the sheet's foot, below the keys.
  // While they are up it stands right above them, under the rate, whole and in view; folded, back under who it's for.
  // Said once either way; a red line stays where it is, beside what it asks to change)
  const splitAboveKeys = START_SIMPLE && padOpen && !!forLine && !forLine.red;
  const sameNames = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const forChanged = !item || (forSome === null) !== item.everyone || (forSome !== null && !sameNames(forSome, item.forNames));

  const today = f.today;
  const lo = [f.days[0]?.date || today, today].sort()[0];
  const hi = [f.days[f.days.length - 1]?.date || today, today].sort()[1];

  const fromReceipt = async (file: File) => {
    setReading(true); setReadNote(null); setError(null);
    const r = await readReceiptPhoto<Currency | null>(tripId, file);
    if (closed.current || !stillOpen(tripId)) return;
    setReading(false);
    if (!r.photo) { setError(r.error || "That picture couldn't be read on this phone."); return; }
    setReceipt({ photo: r.photo, date: r.read?.date || null });
    // (the receipt's own day replaces the day, as Japan's)
    const readDay = r.read?.date && /^\d{4}-\d{2}-\d{2}$/.test(r.read.date) ? r.read.date : day;
    setDay(readDay);
    const prev = filled.current;
    const amountTheirs = pad.text !== "" && pad.text !== prev.amount;
    const whatTheirs = !!what.trim() && what !== prev.what;
    // (the receipt's own money when the reader could tell it; when it couldn't, the money already chosen stays, else the
    // day's, and the note says to check it: never a silent guess)
    const told = r.read?.currency && FOUR.includes(r.read.currency) ? r.read.currency : null;
    const c: Currency = told ?? (moneyChosen ? rowMoney(pad.typing) : openingOn(readDay));
    const amt = r.read?.amount ? padText(r.read.amount, c) : "";
    if (amt) {
      // (the amount in its own row, the keys folded away: the person checks it, then taps who paid)
      const row: PadRow = c === "USD" ? "usd" : "local";
      if (c !== "USD") setLocal(c);
      else if (!chipChosen && pad.text === "") setLocal(firstRowOn(readDay));
      setPad({ typing: row, from: row, text: amt, fresh: true });
      setPadOpen(false);
    } else if (!amountTheirs) setPad(padClear);
    const said = r.read?.what || "";
    if (!whatTheirs) setWhat(said);
    filled.current = { amount: amt || (amountTheirs ? prev.amount : ""), what: whatTheirs ? prev.what : said };
    // (who paid is asked, not assumed, once there's a photo)
    setPaidBy(null);
    setReadNote(amt
      ? told ? `From the receipt: ${money(r.read!.amount!, c)}${said ? `, ${said}` : ""}. Check it, then tap who paid.`
        : `From the receipt: ${money(r.read!.amount!, c)}${said ? `, ${said}` : ""}. It doesn't say which money, so check that too, then tap who paid.`
      : "Scout couldn't find a total on it. If it's a receipt, type the amount; the photo is kept with it.");
  };
  const dropReceipt = () => {
    const prev = filled.current;
    if (pad.text === prev.amount) setPad(padClear);
    if (what === prev.what) setWhat("");
    filled.current = { amount: "", what: "" };
    setReceipt(null); setReadNote(null);
    if (!paidBy) setPaidBy(f.mine);
  };

  const save = async () => {
    if (!paidBy) { setError("Which family paid?"); return; }
    if (!valid) { setError("How much was it?"); return; }
    if (forChanged && !forList.length) { setError("Who is it for?"); return; }
    // (people chosen who are all the paying family's own: the server would refuse it, so the phone says so at once, in
    // the server's words, and sends nothing)
    if (forSome !== null && ownOnly && (!item || forChanged || paidBy !== item.party)) { setError(`That's all ${paidBy}'s own, so there's nothing to share. Who else was it for?`); return; }
    let err: string | null;
    let again = false;
    if (!item) {
      setBusy(true); setError(null);
      // (no list: everyone on the trip that day; before anyone is travelling, the list of everyone on the trip)
      // (and when someone lands later today, the list of the others, so the split is the one the sheet showed)
      // (the server's own default leaves a late lander out, so a tap that counts them sends the day's whole list)
      const forPeople = forSome ?? (noneYet ? everyoneNames : late.length ? byDefault.names : countLate ? there.map((p) => p.name) : null);
      const words = JSON.stringify([paidBy, n, currency, what.trim(), day, forPeople && [...forPeople].sort()]);
      if (keepKey.current?.words !== words) keepKey.current = { words, key: keepKeyFor(tripId, words) };
      ({ err, again } = await addPayment(tripId, { paidBy, amount: n, currency, what: what.trim() || undefined, dayDate: day, ...(forPeople ? { forPeople } : {}),
        clientKey: keepKey.current.key, ...(receipt ? { receipt: receipt.photo } : {}) }, words));
    } else {
      // Only what changed; a changed money always goes with its amount
      const body: Parameters<typeof changePayment>[2] = {};
      if (paidBy !== item.party) body.paidBy = paidBy;
      if (n !== item.amount || currency !== item.currency) { body.amount = n; if (currency !== item.currency) body.currency = currency; }
      if (what.trim() !== (item.what || "")) body.what = what.trim();
      if (forChanged) body.forPeople = forSome; // (null: back to everyone on the trip that day)
      if (day !== startDay) body.dayDate = day;
      if (!Object.keys(body).length) { onClose(); return; }
      setBusy(true); setError(null);
      err = await changePayment(tripId, item.id, body);
    }
    if (closed.current || !stillOpen(tripId)) return;
    setBusy(false);
    if (err) { setError(err); return; }
    const forWords = what.trim() ? `, ${what.trim()}` : "";
    onClose(item ? `Changed: ${paidBy}, ${money(n, currency)}${forWords}` : `${again ? "Already saved" : "Saved"}: ${paidBy}, ${money(n, currency)}${forWords}`);
  };
  const remove = async () => {
    if (!item) return;
    setBusy(true);
    const err = await removePayment(tripId, item.id);
    if (closed.current || !stillOpen(tripId)) return;
    setBusy(false);
    if (err) { setError(err); setRemoving(false); return; }
    onClose(`Removed: ${item.party}, ${money(item.amount, item.currency as Currency)}${item.what ? `, ${item.what}` : ""}`, item.id);
  };

  // (iOS plain buttons carry no underline: batch 115)
  const plain = "min-h-[44px] text-[15px] font-medium text-[#514636]";
  // (the sheet is named as the button that opened it: "+ Add a payment" opens "Add a payment". Batch 239)
  const title = item ? "Change entry" : START_SIMPLE ? "Add a payment" : "Add entry";
  return (
    <EntryFrame label={title} onClose={close} head={<>
      {/* Cancel, the sheet's name, Save: Save always in view, whatever the sheet's length (it sat under the fold) */}
      <div className="h-11 grid grid-cols-[1fr_auto_1fr] items-center">
        <button type="button" onClick={close} className="justify-self-start -ml-1 h-11 min-w-[44px] px-1 text-[17px] text-[#514636]">Cancel</button>
        <h2 className="text-[17px] font-semibold text-[#3a3128]">{title}</h2>
        <button type="button" onClick={save} disabled={busy} className="justify-self-end h-11 min-w-[44px] flex items-center disabled:opacity-50">
          <span className="h-[34px] px-[18px] rounded-[17px] bg-[#3a3128] text-white text-[15px] font-semibold flex items-center active:bg-[#241f1a]">{busy ? "Saving…" : "Save"}</span>
        </button>
      </div>
      {/* (what Save found wrong, and a Save with no answer for a while, right under the row that holds Save) */}
      {error && <p className="pb-1.5 text-sm text-[#8a3a1a]" role="alert">{error}</p>}
      {slow && !item && <p className="pb-1.5 text-sm text-[#514636]" role="status">Still waiting for Wander to answer. You can keep waiting, or Cancel: if it got through, it shows in the list, and typing it again won't save it twice.</p>}
    </>}>
      {!item && (
        <button type="button" onClick={() => receiptInput.current?.click()} disabled={reading}
          className="mt-2 w-full h-11 rounded-xl border border-[#e5ddd0] bg-white flex items-center justify-center gap-2 text-[15px] font-medium text-[#514636] active:bg-[#f5f0ea] disabled:opacity-60">
          {CAMERA}{reading ? "Reading the receipt…" : receipt ? "Take another photo" : "Photo of the receipt"}
        </button>
      )}
      {!item && <input ref={receiptInput} type="file" accept="image/*" className="hidden" aria-hidden tabIndex={-1}
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void fromReceipt(file); }} />}
      {!item && (receipt || readNote) && (
        <div>
          {receipt && (
            <div className="flex items-center gap-3 mt-2">
              <img src={receipt.photo.thumb} alt="The receipt" className="w-10 h-12 object-cover rounded border border-[#e0d8cc]" />
              <p className="flex-1 text-[13px] text-[#514636]" role="status">{readNote}</p>
              <button type="button" onClick={dropReceipt} className={plain}>Remove</button>
            </div>
          )}
          {!receipt && readNote && <p className="text-[13px] text-[#514636] mt-2" role="status">{readNote}</p>}
        </div>
      )}
      {item && (
        <>
          <button type="button" disabled={reading} onClick={() => receiptInput.current?.click()}
            className="mt-2 w-full h-11 rounded-xl border border-[#e5ddd0] bg-white flex items-center justify-center gap-2 text-[15px] font-medium text-[#514636] active:bg-[#f5f0ea] disabled:opacity-60">
            {CAMERA}{reading ? "Saving the receipt…" : item.hasReceipt ? "Replace the receipt's photo" : "Add the receipt's photo"}
          </button>
          {item.hasReceipt && (
            <button type="button" onClick={() => setShowReceipt(true)} className={`${plain} self-start`}>See the receipt</button>
          )}
        </>
      )}
      {item && <input ref={receiptInput} type="file" accept="image/*" className="hidden" aria-hidden tabIndex={-1}
        onChange={async (e) => {
          const file = e.target.files?.[0]; e.target.value = "";
          if (!file) return;
          setReading(true); setError(null);
          const err = await attachReceiptPhoto(tripId, item.id, file);
          if (closed.current || !stillOpen(tripId)) return;
          setReading(false);
          if (err) { setError(err); return; }
          onClose(`${item.hasReceipt ? "Receipt replaced" : "Receipt saved with it"}: ${item.party}, ${money(item.amount, item.currency as Currency)}${item.what ? `, ${item.what}` : ""}`);
        }} />}
      {showReceipt && item && <ReceiptView tripId={tripId} id={item.id} onClose={() => setShowReceipt(false)} />}

      {/* Who paid: the families side by side, each in its colour (a long name wraps, never cut) */}
      <p className="mt-4 mb-1.5 mx-1 text-[13px] font-semibold text-[#6b5d4a]">Who paid</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(f.parties.length, 3)}, minmax(0, 1fr))` }} role="group" aria-label="Who paid">
        {f.parties.map((p, i) => {
          const c = familyColor(i);
          return (
            <button key={p} type="button" data-family-pay={i} onClick={() => setPaidBy(p)} aria-pressed={paidBy === p}
              className="min-h-[48px] px-1.5 py-1 rounded-xl border text-[15px] font-medium leading-[18px] [overflow-wrap:anywhere]"
              style={paidBy === p ? { background: c, borderColor: "transparent", color: "#fff" } : { background: "#fff", borderColor: "#e0d8cc", color: familyInk(i) }}>{p}</button>
          );
        })}
      </div>

      {/* How much: Convert's segmented countries, rows, rate and pad (never the phone's keyboard; Ken, Nov 24: "the ease of
          switching currencies"). Done folds the keys away. */}
      <div ref={padBox} className="mt-4">
        <Segments items={tripMonies.map((m) => ({ value: m, name: COUNTRY_OF[m] }))} chosen={local} onChoose={chooseMoney} attr="data-money-chip" label="Which money" />
        <div className="mt-2.5">
          <MoneyPad pad={pad} setPad={setPad} local={local} rates={f.rates} label={rowLabel} rate={rateWords(local, f.rates)}
            open={padOpen} onOpen={() => setPadOpen(true)} onDone={doneTyping}
            between={splitAboveKeys ? <p data-for-line data-split-above-keys className="mb-2 pl-1 text-[13px] text-[#514636]">{forLine!.words}</p> : undefined} />
        </div>
      </div>

      {/* (the phone's keyboard comes up here, so the pad folds away: the two are never both up) */}
      <input value={what} onChange={(e) => setWhat(e.target.value)} onFocus={foldPad} placeholder="What for (if you like)" aria-label="What for"
        className="mt-3.5 w-full h-12 rounded-xl border border-[#e5ddd0] bg-white px-3.5 text-[16px] text-[#3a3128] placeholder:text-[#7a6b55] focus:outline-none focus:border-[#a89880]" />

      {/* Who it's for: everyone on the trip that day, in blue, unless someone means otherwise */}
      <div role="group" aria-label="Who it's for" className="mt-3.5">
        {forSome !== null && !namesOpen ? (
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span data-for-everyone className="min-h-[44px] px-3.5 rounded-full text-[14px] font-medium text-white inline-flex items-center" style={{ background: SHARED_BLUE }}>
              ✓ Everyone on the trip ({forSome.length})
            </span>
            <button type="button" data-not-everyone onClick={() => setNamesOpen(true)} className={plain}>Not everyone?</button>
          </div>
        ) : forSome === null ? (
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span data-for-everyone className="min-h-[44px] px-3.5 rounded-full text-[14px] font-medium text-white inline-flex items-center" style={{ background: SHARED_BLUE }}>
              {noneYet ? `✓ Everyone on the trip (${everyoneNames.length})` : late.length ? `✓ Everyone on the trip now (${byDefault.names.length})` : `✓ Everyone on the trip that day (${there.length})`}
            </span>
            <button type="button" data-not-everyone onClick={() => setForSome(noneYet ? everyoneNames : byDefault.names)} className={plain}>Not everyone?</button>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <button type="button" onClick={() => setForSome(null)} aria-pressed={false}
              className="self-start min-h-[44px] px-3 rounded-full border-2 text-[14px] bg-white" style={{ borderColor: SHARED_BLUE, color: SHARED_BLUE }}>Everyone on the trip that day</button>
            {f.parties.map((p, i) => {
              const c = familyColor(i);
              const names = f.people.filter((x) => x.party === p).map((x) => x.name);
              const allOn = names.every((name) => forSome.includes(name));
              return (
                <div key={p} className="flex flex-wrap items-center gap-1.5">
                  {/* (the family's name turns its whole family on or off) */}
                  <button type="button" data-family-toggle={i} aria-pressed={allOn}
                    onClick={() => setForSome(allOn ? forSome.filter((name) => !names.includes(name)) : [...forSome, ...names.filter((name) => !forSome.includes(name))])}
                    className="min-h-[44px] min-w-[44px] pr-1 text-left text-[13px] font-semibold" style={{ color: familyInk(i) }}>{p}</button>
                  {names.map((name) => {
                    const on = forSome.includes(name);
                    return (
                      <button key={name} type="button" data-person={name} aria-pressed={on} onClick={() => setForSome(on ? forSome.filter((x) => x !== name) : [...forSome, name])}
                        className="min-h-[44px] min-w-[44px] px-3 rounded-full border-2 text-[14px]"
                        style={on ? { background: c, borderColor: c, color: "#fff" } : { background: "#fff", borderColor: "#e0d8cc", color: familyInk(i) }}>{name.trim().split(/\s+/)[0]}</button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
        {forSome === null && late.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 mt-1">
            <p data-lands-later className="text-[13px] text-[#514636]">{landingLine(late)}</p>
            <button type="button" data-count-them onClick={() => setCountLate(true)} className={plain}>{countThemWords(late)}</button>
          </div>
        )}
        {/* (said once: while the red message under Save says the same, this line waits) */}
        {forLine && !splitAboveKeys && !error?.startsWith(forLine.words) && <p data-for-line className={`text-[13px] mt-1.5 ${forLine.red ? "font-medium" : "text-[#514636]"}`} style={forLine.red ? { color: CHECK_RED } : undefined}>{forLine.words}</p>}
        {forSome === null && !there.length && !noneYet && (
          <div className="flex flex-wrap gap-x-4">
            <button type="button" data-everyone-on-trip onClick={() => setForSome(f.people.map((p) => p.name))} className={plain}>Everyone on the trip ({f.people.length})</button>
            <button type="button" onClick={() => setForSome([])} className={plain}>Choose people</button>
          </div>
        )}
      </div>

      {/* The day: today's, or the receipt's, unless changed */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3">
        {/* ("Today" only when it is the phone's own date too: the trip's day runs ahead of an evening in California) */}
        <p data-day-line className="text-[14px] text-[#3a3128]">Day: {day === today && day === new Date().toLocaleDateString("en-CA") ? `Today, ${shortDay(day).replace(",", "")}` : shortDay(day)}</p>
        {dayOpen
          ? <input type="date" data-day-input value={day} min={lo} max={hi} aria-label="Which day"
              onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) changeDay(e.target.value); }}
              className="min-h-[44px] rounded-xl border border-[#e0d8cc] bg-white px-2 text-[16px] text-[#3a3128]" />
          : <button type="button" data-day-change onClick={() => setDayOpen(true)} className={`${plain} min-w-[44px]`}>Change</button>}
      </div>

      {item && (removing ? (
        <div className="mt-2 flex items-center gap-4 border-t border-[#ece5da] pt-2">
          <span className="text-sm text-[#3a3128]">Remove it for everyone?</span>
          <button type="button" onClick={remove} disabled={busy} className="min-h-[44px] text-[15px] font-medium text-[#8a3a1a]">Remove it</button>
          <button type="button" onClick={() => setRemoving(false)} className={plain}>Leave it</button>
        </div>
      ) : <button type="button" onClick={() => setRemoving(true)} className="mt-2 self-start min-h-[44px] text-[15px] font-medium text-[#8a3a1a] border-t border-[#ece5da] pt-2">Remove this entry</button>)}
    </EntryFrame>
  );
}

/** The camera on the receipt's button: a line icon in the app's ink (it was a 📷) */
const CAMERA = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.5" />
  </svg>
);

/**
 * The entry sheet's frame (batch 115): the screen's full width (a phone's; on an iPad, the bar's width), up from the
 * bottom over the bar, its top just under the phone's status bar. Its head (Cancel, the name, Save) stays put; the rest
 * scrolls inside it. On an iPad it hangs 48 pt from the top and is as tall as what it holds, so Save stays where it is
 * when the keys fold (hung from the bottom, a fresh review saw the whole sheet drop 224 pt at Done). Its own frame, so Japan's Budget (MoneyPage.tsx Card) is untouched. The phone's Back and a tap
 * outside close it, as they close Card.
 */
function EntryFrame({ label, onClose, head, children }: { label: string; onClose: () => void; head: ReactNode; children: ReactNode }) {
  useBackToClose(true, () => onClose());
  // Its head, pulled down, closes it as Cancel does (the same handle as Convert's; Ken, Dec 15 2026)
  const pull = useDragToClose<HTMLElement>(() => onClose());
  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-[rgba(36,31,26,.38)]" onClick={onClose} />
      <section ref={pull.sheet} role="dialog" aria-label={label} data-entry-sheet
        className="absolute inset-x-0 mx-auto bottom-0 w-full max-w-lg bg-[#faf8f5] rounded-t-[24px] flex flex-col top-[calc(env(safe-area-inset-top,0px)+7px)] min-[700px]:top-12 min-[700px]:bottom-auto min-[700px]:max-h-[calc(100dvh-96px)] min-[700px]:rounded-b-[24px]"
        style={{ boxShadow: "0 -10px 30px rgba(36,31,26,.18)" }}>
        <div className="shrink-0 px-4" {...pull.head}>
          <Grabber />
          {head}
        </div>
        {/* (each part keeps its own height: in a column longer than the screen, flex would squash them) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 flex flex-col [&>*]:shrink-0" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
          {children}
        </div>
      </section>
    </div>
  );
}
