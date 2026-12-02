/**
 * A reviewer account (Dec 2 2026). Ken: "Please keep instinct out of the way, but do not hide its existence."
 *
 * A trip membership whose role is "reviewer" belongs to an account that checks Wander for Ken. It stays on the People
 * screen, last, under REVIEWER_LABEL. It is in no other list of who is on the trip: the invitation page's "already
 * here", who "Tell everyone" goes to, who has or hasn't seen a message, a maybe's "Seen by", a notice to a phone.
 * What it may do in Wander is a traveler's (middleware/role.ts reads any role but owner and planner as "traveler").
 */
export const REVIEWER = "reviewer";
/** What people are told it is (the words are Ken's to change) */
export const REVIEWER_LABEL = "Ken's AI reviewer";
export const isReviewer = (m: { role?: string | null }) => m.role === REVIEWER;
