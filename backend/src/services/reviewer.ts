/**
 * A reviewer account (Dec 2 2026). Ken: "Please keep instinct out of the way, but do not hide its existence." Then, for
 * everyone who doesn't plan the trip (Dec 8 2026, his "Yes to full plan", item 5 of the learning walk's plan): it is
 * shown to Ken and Larisa only.
 *
 * A trip membership whose role is "reviewer" belongs to an account that checks Wander for Ken. It stays on the People
 * screen, last, under REVIEWER_LABEL, for whoever plans the trip and for the account itself. No one else is shown it:
 * not on People, not in History or Home's Recent activity, not in a notice over a screen, not by Scout
 * (services/logLines.ts). It is in no other list of who is on the trip: the invitation page's "already
 * here", who "Tell everyone" goes to, who has or hasn't seen a message, a maybe's "Seen by", a notice to a phone.
 * What it may do in Wander is a traveler's (middleware/role.ts reads any role but owner and planner as "traveler").
 */
export const REVIEWER = "reviewer";
/** What people are told it is (the words are Ken's to change) */
export const REVIEWER_LABEL = "Ken's AI reviewer";
export const isReviewer = (m: { role?: string | null }) => m.role === REVIEWER;
