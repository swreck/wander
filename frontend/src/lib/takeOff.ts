/**
 * "Take off this day" on a plan someone added in Wander shows to the person who added it and to the trip's first member
 * only (Batch 241 J2, the lead's ruling, Dec 22 2026: the rule the maybes had). The server says which (`canTakeOff`, on
 * each plan it lists) and refuses anyone else. A plan still on this phone is the person's own. A list kept from before
 * the server said: the person who added it only.
 */
export const mayTakeOffDay = (c: { addedBy: string; _pending?: boolean; canTakeOff?: boolean }, me: string | null | undefined): boolean =>
  !!c._pending || c.canTakeOff === true || (c.canTakeOff === undefined && !!me && c.addedBy === me);
