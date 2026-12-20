/**
 * Scout's three tips (Batch 224, start-simple-plan.md): the proactive part, with no model call and nothing billed. A tip
 * is a floating ask named "tip", last in line: it shows only on a visit where no other ask showed, at most one a day,
 * each once ever (used.tip.<key>), and only for a thing the person has not used. The words are the plan's, final.
 * Pure: components/ScoutTip.tsx calls it; backend/tests/start-simple-224-phone.test.ts checks it.
 */
import type { Used } from "./barFor";

export type TipKey = "convert" | "phrases" | "ask";
export type Tip = { key: TipKey; words: string; yes: string; no: string };

/** The question the "ask" tip offers, waiting in Scout's box, never sent */
export const ASK_TIP_QUESTION = "What's the plan for tomorrow?";

export interface TipPerson {
  /** a message has ever been sent to Scout by this person */
  askedScout: boolean;
}
export interface TipDay {
  /** which of the person's own days today is: 1 for their first; null outside their days */
  n: number | null;
  /** today's date on the trip's clock, YYYY-MM-DD */
  date: string;
  /** the person's landing on their first day, minutes after midnight on the trip's clock; null when the plan has none */
  landsAt: number | null;
  /** the Convert card's name for today's money ("Vietnamese dong"); null when it has none */
  currency: string | null;
  /** the phrase card's language for today's country ("Vietnamese"); null when it has none */
  language: string | null;
}

/**
 * The tip due now, or null.
 * @param now minutes after midnight on the trip's clock
 * @param scoutCard the screen carries Scout's own card ("Ask Scout", its questions to tap): the "ask" tip says the same
 *   thing again and is never due there (Batch 232f; the third reader found the two stacked on one Home)
 */
export function tipDue(person: TipPerson, used: Used, now: number, day: TipDay, scoutCard = false): Tip | null {
  if (day.n === null || day.n < 1) return null;
  const shown = used.tip || {};
  // (one a day)
  if (Object.values(shown).some((d) => d === day.date)) return null;
  // (on the first day, no tip before the landing: a person still in the air is told nothing about the country yet)
  if (day.n === 1 && day.landsAt !== null && now < day.landsAt) return null;
  if (day.n === 1 && !shown.convert && !used.convert && day.currency && now >= (day.landsAt ?? 9 * 60)) {
    return { key: "convert", words: `Prices here are in ${day.currency}. Convert, on the bar, turns a price into dollars.`, yes: "Show me", no: "Not now" };
  }
  if ((day.n === 1 || day.n === 2) && !shown.phrases && !used.phrases && day.language && now >= 11 * 60 && now < 20 * 60) {
    return { key: "phrases", words: `Phrases, on the bar, has the everyday lines in ${day.language}. Each one can fill the screen to show someone.`, yes: "Show me", no: "Not now" };
  }
  if (!scoutCard && day.n >= 2 && !shown.ask && !person.askedScout && !used.scout) {
    return { key: "ask", words: "Ask me anything about the plan. A start: what's the plan for tomorrow?", yes: "Ask that", no: "Not now" };
  }
  return null;
}
