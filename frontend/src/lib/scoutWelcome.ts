/**
 * Scout's first open (Batch 242 Round Two, Part G). The lead's picture of it: a person who had never opened Scout got six
 * lines of how-to, ONE suggested question, and a yellow card asking for feedback on a thing they had not used yet. Ken
 * (Dec 18 2026): "help people to start simple, see value, then see more". The four questions are the value, so they come
 * right under the two opening sentences, and the how-to is one quiet line under them.
 * Pure: components/ChatBubble draws it; backend/tests/b242-scout-open-phone.test.ts checks it.
 */

/** The mic's half of the how-to line, where the phone can listen (Batch 241 A: the words wait in the box) */
export const MIC_WORDS = "Tap the mic to talk; your words wait in the box until you send them.";
/** The camera's half on a phone (its button sits where Send is while the box is empty) */
export const CAMERA_WORDS = "Tap the camera to show me a menu, a ticket or a sign.";
/** A computer's, which has no camera button: the paperclip, pasting and dragging */
export const COMPUTER_FILE_WORDS = "I can read a photo or a file too. Paste it in, tap the paperclip, or drag it here.";

/** The quiet line under the questions: the mic (where the phone can listen), then the camera, or a computer's words */
export function howToWords(o: { speech: boolean; computer: boolean }): string {
  return [o.speech ? MIC_WORDS : null, o.computer ? COMPUTER_FILE_WORDS : CAMERA_WORDS].filter(Boolean).join(" ");
}

/**
 * The opening sentence's end (Batch 243 D, the reader of Batch 242: on a first open, Home's "Ask Scout anything about the
 * trip", the welcome's "Ask me anything about the trip." and the box's "Ask about the trip…" said one thing three times).
 * With the questions drawn under it, the sentence ends at "…and I can look things up online."; with none drawn, it keeps
 * its invitation.
 */
export function openingEnd(questionsDrawn: boolean): string {
  return questionsDrawn ? "." : ". Ask me anything about the trip.";
}

/** The how-to line's short form (Batch 243 E): at 393 pt with the iPhone's home-indicator space the whole line did not fit
 *  under the four questions and was left out, with about 42 pt empty. A phone's only: a computer has no camera button. */
export const SHORT_CAMERA_WORDS = "Tap the camera to show me a menu or a sign.";
export type HowToForm = "full" | "short" | "none";
/** Which how-to line is drawn: the whole one when it fits whole; else the short one on a phone when it fits whole; else
 *  none. Never a clipped line. */
export function howToForm(o: { fullFits: boolean; shortFits: boolean; computer: boolean }): HowToForm {
  return o.fullFits ? "full" : !o.computer && o.shortFits ? "short" : "none";
}
/** Once smaller in an opening, never larger again until the panel opens again (as a question does: Batch 239) */
export function howToCapped(cap: HowToForm | null, now: HowToForm): HowToForm {
  const rank: Record<HowToForm, number> = { none: 0, short: 1, full: 2 };
  return cap !== null && rank[cap] < rank[now] ? cap : now;
}

/**
 * The "Tell Ken" card in Scout's conversation: never while the conversation is empty (the welcome and its questions are
 * on the screen, and the person has not used Scout yet), nor while today's opening words and questions stand under an
 * older day's exchange. From the first answer on it shows by its own schedule (lib/tellKen tipDue: the days, closed for
 * the day, never after one was sent), under the newest answer, never while an answer is on its way (Batch 232q: a tip
 * never sits over an answer).
 */
export function tellKenShows(o: { due: boolean; open: boolean; answered: boolean; sending: boolean; closedThisOpening: boolean; questionsOnScreen: boolean }): boolean {
  return o.due && o.open && o.answered && !o.sending && !o.closedThisOpening && !o.questionsOnScreen;
}
