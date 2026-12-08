/**
 * A PERSON'S OWN DAYS, ON THE PHONE (the night review's B1, Nov 30 2026; written before the build)
 *
 * The server tells the phone a person's own days on the trip (`mine`, from /guide/status). Home and Next start and end
 * on those days: the count before the trip is to the person's own first day, and the day after their last, the trip is
 * behind them, while others travel on. A flight or check-in of their own in Wander still decides the first day, as it
 * always has (it is the day they leave home). With none, the first day comes from the trip's list of people: that is
 * the day they join the group, not the day they leave home, so the words say "join" and never "leave".
 * Batch 156 (Dec 7 2026): the list's day wins when it is earlier than that first line, which then is not the day they
 * leave, and `noFlight` says Wander holds no flight for the day they start.
 */
import { describe, it, expect } from "vitest";

const P: any = await import("../../frontend/src/lib/planScreens.ts");

const FIRST = "2031-12-14", LAST = "2032-01-08";
const TOUR = { from: "2031-12-25", to: "2032-01-01" };

describe("myDays: the first and last day that are this person's", () => {
  it("nothing known: the trip's own days (Japan, and every trip before this)", () => {
    expect(P.myDays(null, FIRST, LAST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
    expect(P.myDays(undefined, FIRST, LAST, undefined)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
    expect(P.myDays({ from: null, to: null }, FIRST, LAST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
  });
  it("the tour's eight days and no flight in Wander: those days, and she joins", () => {
    expect(P.myDays(TOUR, FIRST, LAST)).toEqual({ first: "2031-12-25", last: "2032-01-01", joins: true, noFlight: true });
  });
  it("the whole trip: the trip's days, and nobody 'joins' on its first day", () => {
    expect(P.myDays({ from: FIRST, to: LAST }, FIRST, LAST, FIRST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
    expect(P.myDays({ from: FIRST, to: LAST }, FIRST, LAST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
  });
  it("a flight of their own decides the first day: the day they leave home, a day before the list's", () => {
    expect(P.myDays({ from: "2031-12-22", to: LAST }, FIRST, LAST, "2031-12-21")).toEqual({ first: "2031-12-21", last: LAST, joins: false, noFlight: false });
  });
  it("a first line later than the list's day is not the day they leave: the list's day, and no flight to show (Batch 156: a family flies the day before its first line, a hotel check-in)", () => {
    expect(P.myDays(TOUR, FIRST, LAST, "2031-12-26")).toEqual({ first: "2031-12-25", last: "2032-01-01", joins: false, noFlight: true });
    expect(P.myDays({ from: "2031-12-20", to: "2032-01-01" }, FIRST, LAST, "2031-12-21")).toEqual({ first: "2031-12-20", last: "2032-01-01", joins: false, noFlight: true });
  });
  it("a first line on the list's day decides it, with its flight", () => {
    expect(P.myDays(TOUR, FIRST, LAST, "2031-12-25")).toEqual({ first: "2031-12-25", last: "2032-01-01", joins: false, noFlight: false });
  });
  it("a flight on or before the trip's first day: the trip's first day, as before", () => {
    expect(P.myDays(null, FIRST, LAST, FIRST).first).toBe(FIRST);
    expect(P.myDays(null, FIRST, LAST, "2031-12-13").first).toBe(FIRST);
  });
  it("only one end known: the other is the trip's", () => {
    expect(P.myDays({ from: "2031-12-25", to: null }, FIRST, LAST)).toEqual({ first: "2031-12-25", last: LAST, joins: true, noFlight: true });
    expect(P.myDays({ from: null, to: "2032-01-01" }, FIRST, LAST)).toEqual({ first: FIRST, last: "2032-01-01", joins: false, noFlight: false });
  });
  it("a day outside the trip, or one that isn't a date, is never believed", () => {
    expect(P.myDays({ from: "2030-12-25", to: "2033-01-01" }, FIRST, LAST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
    expect(P.myDays({ from: "Dec 25", to: "" }, FIRST, LAST)).toEqual({ first: FIRST, last: LAST, joins: false, noFlight: false });
  });
  it("a last day before the first: the trip's last day", () => {
    expect(P.myDays({ from: "2031-12-25", to: "2031-12-20" }, FIRST, LAST)).toEqual({ first: "2031-12-25", last: LAST, joins: true, noFlight: true });
    expect(P.myDays({ from: null, to: "2031-12-20" }, FIRST, LAST, "2031-12-22")).toEqual({ first: "2031-12-22", last: LAST, joins: false, noFlight: false });
  });
});

describe("startWords: Next's line before the trip", () => {
  it("as it was: the trip's first day, or the day you leave", () => {
    expect(P.startWords(FIRST, FIRST, FIRST, "2031-11-17")).toBe("The trip starts in 27 days");
    expect(P.startWords("2031-12-22", FIRST, "2031-12-21", "2031-12-20")).toBe("You leave tomorrow");
    expect(P.startWords("2031-12-22", FIRST, "2031-12-21", "2031-12-21")).toBe("You leave today");
  });
  it("someone whose first day comes from the list joins the trip: Wander doesn't know the day they leave home", () => {
    expect(P.startWords("2031-12-25", FIRST, "2031-12-25", "2031-12-20", true)).toBe("You join the trip in 5 days");
    expect(P.startWords("2031-12-25", FIRST, "2031-12-25", "2031-12-24", true)).toBe("You join the trip tomorrow");
  });
});
