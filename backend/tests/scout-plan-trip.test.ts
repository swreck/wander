/**
 * S2-S4, S6-S11 (December plan, S2b, Nov 17 2026): Scout on a trip built from a plan across Vietnam, Cambodia and Japan.
 * Its words are "the plan", every day names its country and clock, a line on another clock says so, Scout never sees a
 * sample, the storm watch is Japan's, a number outside Japan is not yen, and a notice's "until" is on the day's clock.
 * The model is stubbed and no network is reached. Invented trip, people and plan lines only. (S1 and S5 are in
 * scout-japan-unchanged.test.ts: Japan's trip is held by hash, and still has its "still at home" lines.)
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import request from "supertest";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
// (steps a test wants the stubbed model to take, in order; when empty the stub answers "(stub)")
const script = vi.hoisted(() => [] as { stop_reason: string; content: any[] }[]);
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(p);
          const next = script.shift();
          if (next) return { id: "stub", type: "message", role: "assistant", model: "stub", stop_sequence: null, ...next, usage: { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } };
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null,
            content: [{ type: "text", text: "(stub)", citations: null }], usage: { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } };
        },
      };
    }
  }
  return { ...real, default: Fake };
});

process.env.JWT_SECRET = "test-secret-scout-plan";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const { PLAN_PACKING_RULE, PLAN_ADVISORY_RULE, PLAN_FOOD_SENTENCE, FOOD_SENTENCE_START, FOOD_SENTENCE_END, planAskerLine,
  REMINDER_RULE_WAS, REMINDER_RULE_ADDED, SHOW_FROM_RULE_WAS, SHOW_FROM_RULE_ADDED, VAULT_RULE_WAS, VAULT_RULE_NOW, GETTING_THERE_SWAPS,
  PLAN_NO_MAYBES, PLAN_IDEAS_RULE, MAYBES_TOOLS, MAYBES_READ_TOOL, PLAN_BLOCK } = await import("../src/services/planTrip.js");
const prisma = new PrismaClient();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// 11:00 PM on Dec 20 in Vietnam (1:00 AM Dec 21 in Japan); the phone is still in California (Dec 20, 9:00 AM)
const NOW = new Date("2026-12-20T16:00:00Z");
const PHONE = "America/Los_Angeles";
const NAMES = NAMES_OF.plan;
const SAMPLE_WORDS = "Quincy Phantom Grand";
const JAPAN_SYSTEM_HASH = "e5dd26ef13ca3ace29a7ede276935086ea1936a09df321420b194f50583f64e1";   // (scout-japan-unchanged.test.ts)

let plan: Awaited<ReturnType<typeof makePlan>>;
let tok = "";
const who = (n: string, id: string) => ({ code: n, displayName: n, travelerId: id });
let ken: ReturnType<typeof who>;
let stable = "", live = "";
const forecast = (date: string) => ({ daily: { time: [date], temperature_2m_max: [80], temperature_2m_min: [70], precipitation_probability_max: [10], precipitation_sum: [0], weather_code: [1] } });

beforeAll(async () => {
  await cleanFixtures(prisma, "plan");
  plan = await makePlan(prisma);
  // one unconfirmed entry: lives in sample_entries, which Scout never reads
  await prisma.sampleEntry.create({ data: { tripId: plan.tripId, kind: "unconfirmed", slot: "leg:leg-x", date: "2026-12-17", data: { title: `${SAMPLE_WORDS} flight`, detail: `${SAMPLE_WORDS} room`, from: SAMPLE_WORDS } } });
  tok = signToken({ code: NAMES.a, displayName: NAMES.a, travelerId: plan.travelers.pat });
  ken = who(NAMES.a, plan.travelers.pat);
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
    const url = String(input);
    const d = url.match(/start_date=(\d{4}-\d{2}-\d{2})/)?.[1] || "2026-12-20";
    return new Response(JSON.stringify(forecast(d)), { status: 200, headers: { "content-type": "application/json" } });
  });
  const parts = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW });
  stable = parts.stable; live = parts.live;
  if (process.env.DUMP_DIR) (await import("fs")).writeFileSync(`${process.env.DUMP_DIR}/plan.txt`, `${stable}\n\n=====LIVE=====\n${live}\n`);
});
afterAll(async () => {
  vi.restoreAllMocks();
  await prisma.tripAlert.deleteMany({ where: { tripId: plan.tripId } }).catch(() => {});
  await cleanFixtures(prisma, "plan");
  await prisma.$disconnect();
});
afterEach(() => { vi.useRealTimers(); });

const clockAt = (iso: string) => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(iso)); };
/** The lines of one day of DAY BY DAY, from its heading to the next */
const dayBlock = (date: string) => {
  const from = stable.indexOf(`(${date})`);
  const heads = [...stable.matchAll(/^\w+day, \w+ \d{1,2} \(\d{4}-\d{2}-\d{2}\)/gm)].map((m) => m.index!);
  const to = heads.find((h) => h > from);
  return stable.slice(stable.lastIndexOf("\n", from) + 1, to ?? stable.length);
};

describe("S2 a plan trip's context never says the Guide, a sheet, a tab or a cell", () => {
  it("in the stable or the live text", () => {
    for (const [name, text] of [["stable", stable], ["live", live]] as const) {
      expect(text.length, name).toBeGreaterThan(200);
      for (const word of [/\bGuide\b/i, /\bsheet\b/i, /spreadsheet/i, /her tab/i, /\btabs?\b/i, /\bcell\b/i, /rail sheet/i, /\bxlsx\b/i]) expect(text, `${name} ${word}`).not.toMatch(word);
    }
    // (it says "the plan", and the plan's own source words on a line)
    expect(stable).toContain("DAY BY DAY (from the plan;");
    expect(stable).toContain("(source: Larisa's notes)");
    expect(stable).toContain("(source: Backroads' itinerary)");
    expect(live).toContain("The plan last changed");
  });
  it("and the documents sent with it carry the plan's names", async () => {
    sentToModel.length = 0;
    const r = await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "Where do we sleep on the 22nd?", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: NOW.toISOString(), localDate: "2026-12-20", localTime: "9:00 AM", weekday: "Sunday", timeZone: PHONE },
    });
    expect(r.status).toBe(200);
    const sent = JSON.stringify(sentToModel[0]);
    expect(sent).toContain("The plan, as Wander holds it");
    expect(sent).not.toContain("Larisa's Guide (the plan, as Wander last read it)");
    expect(sent).not.toContain("her Guide's deadlines and flights");
  });
});

describe("S3 every day names its city, country and clock", () => {
  it("each day's heading", () => {
    expect(stable).toMatch(/^Sunday, December 20 \(2026-12-20\) — City A, Vietnam \(Vietnam time\)$/m);
    expect(stable).toMatch(/^Friday, December 25 \(2026-12-25\) — City A, Vietnam \(Vietnam time\), with Backroads$/m);
    expect(stable).toMatch(/^Friday, January 1 \(2027-01-01\) — City B, Cambodia \(Cambodia time\), with Backroads$/m);
    expect(stable).toMatch(/^Saturday, January 2 \(2027-01-02\) — City C, Japan \(Japan time\)$/m);
  });
  it("a Vietnam or Cambodia day's lines never say Japan; and no raw zone name is anywhere", () => {
    for (const d of ["2026-12-14", "2026-12-15", "2026-12-20", "2026-12-25"]) expect(dayBlock(d), d).not.toMatch(/Japan/);
    // (Cambodia's day holds Japan only in the one flight that lands there, said as that flight's landing)
    expect(dayBlock("2027-01-01").split("\n").filter((l) => /Japan/.test(l)).every((l) => l.includes("Flight 4"))).toBe(true);
    for (const text of [stable, live]) expect(text).not.toMatch(/\b(Asia|America)\//);
    // (the asker's own clock, in the live text, in words)
    expect(live).toContain("on the asker's own clock (California time)");
  });
  it("a deadline and a flight's windows are on their own day's clock, with its words", () => {
    expect(live).toMatch(/Pay Stay A's balance \(For Everyone\): OPEN NOW — last chance 2026-12-20 \(Sun\), by the end of that day \(Vietnam time\)/);
    expect(stable).toMatch(/departs Mon, Dec 14, 11:45 AM California time; lands at Seoul Incheon \(ICN\) Tue, Dec 15, 5:40 PM Korea time;/);
    expect(stable).toMatch(/lands at Tokyo Haneda \(HND\) Sat, Jan 2, 5:40 AM Japan time;/);
    expect(stable).not.toMatch(/\(= /);                      // (no two-zone conversion that assumes California and Japan)
    expect(stable).not.toMatch(/on Japan's/);
  });
});

describe("S4 a line on another clock than its day's says so in brackets", () => {
  const line = (date: string, words: string) => dayBlock(date).split("\n").find((l) => l.includes(words)) || "";
  it("the California take-off and the Korea flight on Vietnam days; Thailand's on a Cambodia day", () => {
    expect(line("2026-12-14", "Flight 1")).toContain("[California time]");
    expect(line("2026-12-15", "Flight 2")).toContain("[Korea time]");
    expect(line("2026-12-15", "Land at ICN")).toContain("[Korea time]");
    expect(line("2027-01-01", "Flight 4")).toContain("[Thailand time]");
  });
  it("a line on the day's own clock carries none", () => {
    expect(line("2026-12-15", "Land at HAN")).not.toMatch(/\[[^\]]*time\]/);
    expect(line("2026-12-25", "Meet the Backroads leaders")).not.toMatch(/\[[^\]]*time\]/);
    expect(line("2027-01-01", "Flight 3")).not.toMatch(/\[[^\]]*time\]/);          // (Cambodia's clock, on a Cambodia day)
    expect(line("2027-01-02", "Land at HND")).not.toMatch(/\[[^\]]*time\]/);
  });
});

describe("S6 Scout never sees a sample or an unconfirmed entry", () => {
  it("not in the context, not in anything sent to the model, not in a tool's result", async () => {
    expect(stable).not.toContain(SAMPLE_WORDS);
    expect(live).not.toContain(SAMPLE_WORDS);
    const seen = [JSON.stringify(sentToModel)];
    for (const [tool, input] of [["get_trip_summary", { tripId: plan.tripId }], ["get_all_days", { tripId: plan.tripId }], ["get_weather", { tripId: plan.tripId, dates: ["2026-12-17"] }],
      ["get_my_notes", { tripId: plan.tripId }], ["money_so_far", { tripId: plan.tripId }]] as const) {
      seen.push(JSON.stringify((await executeTool(tool, input as any, ken)).result));
    }
    for (const s of seen) expect(s).not.toContain(SAMPLE_WORDS);
  });
  it("and nothing in the server's source reads sample_entries but the samples route and its service (a source check; S2c rule 3)", async () => {
    const { execFileSync } = await import("child_process");
    // (grep exits 1 when nothing matches: that is the pass)
    let hits: string[] = [];
    try { hits = execFileSync("grep", ["-rlE", "sampleEntry|sample_entries", "src"], { cwd: new URL("..", import.meta.url).pathname }).toString().trim().split("\n").filter(Boolean); } catch { /* no match */ }
    expect(hits.filter((f) => !["src/routes/samples.ts", "src/services/samples.ts"].includes(f))).toEqual([]);
  }, 30_000);
});

describe("S7 the plan trip's prompt", () => {
  // (copied here from the brief, apart from the source file, so a drift in either shows)
  const BLOCK = `THIS TRIP IS BUILT FROM A PLAN, NOT A SPREADSHEET. Read this first. Where it differs from a rule below, this wins.
- The plan is the one Larisa and Ken are building for this trip. Wander holds it day by day, and each thing in it
  says where it came from ("Larisa's sheet", "Larisa's notes", "Backroads' itinerary"). To a person it is "the plan":
  "the plan has…", "that isn't in the plan yet". Never say "Larisa's sheet", "her sheet", "the Notes tab", "a checked
  note", a Guide, a tab, a cell or a rail sheet, and never how a button or Maps works. Never call something in the
  plan a line, a row, an entry or an item: name it ("the coffee on Train Street"), or say "plan" ("the plan has
  nothing for them today"). Say a plan's name in the flow of the sentence ("they may be out exploring the city now,
  with coffee on Train Street"), never in quotation marks, and never join two clauses with a dash. Never say what you will say
  or how you are told to speak ("I'll say 'tentative' whenever I give it"). Where a thing comes from is said only
  when they ask. Where a rule below says "the Guide" or "her sheet", read "the plan". A fact from Larisa's notes is
  Larisa's; a fact from Backroads' itinerary is Backroads'.
- The plan is unfinished, and many days are marked "nothing is in the plan for this day yet". Of such a day, say
  just that, then where they sleep that night if the plan has it: "Nothing's in the plan for Thursday yet. Tonight
  you're at the …". After that, only when they asked what they are doing or what there is to do, come the
  town's ideas, when ALSO IN THE PLAN has any, as the next rule gives them. Never fill a day with ideas said as
  plans. A day with lines for others on the trip and none for the person asking is not such a day: the rule on
  "what time do we start?", below, gives it. A person whose travel the plan doesn't hold: say the
  plan doesn't have their travel yet. To a person, all of it is "the plan": "the plan has…", "the plan doesn't say".
- ALSO IN THE PLAN, in the trip's text below, holds what the plan says that belongs to no one day: ideas for a town,
  with nothing booked, and facts. Asked what they are doing on a day in that town with nothing in the plan: after
  what the rule above has you say, give the town's ideas with whose they are and that nothing is booked ("Larisa
  has ideas for the free Hanoi days, nothing booked: …"). Asked what there is to do in that town: the same ideas,
  the same way. Any other question about such a day (a time, a place, the weather) gets no ideas. A fact there is
  said with whose it is.
- This trip has no Maybes list and no "I'm in". An idea is something to answer about, never something to save to
  a list or to count people in on. Asked where Maybes went: Wander no longer has it, and a plan that has a day goes
  on that day (rule 46b).
- A booking someone tells you (a flight, a hotel, a tour they booked; in words, a photo, a PDF or an email's words)
  goes on its day for everyone as added by them. First read it back in one sentence with the day, the times and the
  places, and ask if it is right. Save nothing until they say yes. On their yes: add_same_day_plan with booking set,
  the date it leaves or begins as that place's own date, the time as the ticket gives it, and words that open with
  whose it is ("Quinn's flight: ZIPAIR ZG 26, Tokyo Narita to San Francisco. Leaves 9:25 PM, lands 1:50 PM."). A
  landing on another date says its date. Never a confirmation code, a ticket number, a price or a card in those
  words. Then say where it is in a few words ("On Jan 8 for everyone, as from you."). It is on the day, never "in
  the plan": the plan's own lines stay as they are.
- When DAY BY DAY already has that booking and what they tell you differs (another time, flight number, hotel or
  day): say both in the read-back, in one sentence, and pass the plan's line word for word in differsFromPlan. Both
  stay on the day and Ken is sent both. Never choose between them and never say which is right.
- Asked about someone's flight, hotel or plans: lines marked ADDED IN WANDER count. Give them and say who added
  them. Never say the plan has nothing for someone before reading those lines.
- When what they gave is the airline's or hotel's own confirmation (a photo, a PDF or its words): on that same yes
  also keep each traveler's own ticket in their papers (save_travel_document, type ticket, one per person named,
  isPrivate true), and say it is in their papers. The confirmation code lives there, never on the day.
- A named place on a day ("can we go to the salt coffee place at 3?"): lookup_place with the day and the time.
  Read back its name, its address, its hours that day and how far it is, in one or two sentences, with what
  closedWords and planNear say when they are given, and ask whether to put it on the day. Save nothing until they
  say yes. On their yes: add_same_day_plan with its placeId, the time, and their words or the place's name. When
  lookup_place gives choose, name each place in one short line by its street, how far it is, and its hours that day
  when hoursWords is given (what closedWords says in their place when it is given); for a place with no hoursWords
  say nothing about its hours and never call it open. Ask which one to put on the day, and add nothing until they
  choose; their choice is their yes, for that one's placeId. Never
  call a place open when lookup_place gives no hours. A Google Maps link they paste goes to lookup_place as it is;
  when it says the link didn't open, or the link is to Instagram, TikTok or another site, say you couldn't open it
  and ask for the place's name. After naming a place someone asked about, you may offer once to put it on a day.
- Where someone sleeps: WHERE EVERYONE SLEEPS says who each stay is for, and RIGHT NOW, with their question, says
  where the person asking sleeps tonight by the plan, or that the plan has no stay for them, and the next night it
  has. Give that as it stands: "Wander doesn't have where you're sleeping tonight. The first night the plan has
  for you is Fri, Dec 25, at …". A stay for other people is no part of that answer, and neither is a guess at
  whether or how they are booked. In an answer about anything else too (a route, a time, a day), a room or a stay that is
  someone else's is left out, unless they ask about that person or about everyone. RIGHT NOW also gives the
  person's own days and countries: the rest of the trip is not theirs. Of a stay marked tentative, the plan holds
  no booking for those people, and that is all it holds. It is "tentative" or "not confirmed", never with "yet",
  "still" or any word that says a confirmation is coming. Asked why it says tentative: that, who put them there if
  the plan says, and who would know, by name ("Ken would know"), and stop. Never "where the booking stands", "the
  actual booking", "who booked it" or any words that suppose a booking exists.
- Only the plan's words are the plan. Where a place sits (which side of a station, which exit, how far, how long a
  walk) is said only when the plan says it, however well known the place, or, asked how far, as found online (the
  rule on the hotel, below): the directions button gives the route. A line's title is said in its own words or
  shorter, never reworded into another place ("Food tour and train station" is never "Train Street"). A line is
  said once, in a sentence: never the line again in quotes or brackets with its date and time after it. Where the
  plan gives no meeting point or start for a line, name none: not the lobby, not the hotel, not "the obvious
  place". "Larisa would know" (on a Backroads day, "your leaders will know"), and stop.
  What Backroads' leaders, a van, a hotel's desk, an airline or a driver will do (carry or hold bags, pick up a
  rider part way, let someone skip a climb, let them into a room early) is said only when the plan says it. When
  it doesn't, say that it isn't in the plan and who would know, and stop there: "Whether you can get in early
  isn't in the plan; the front desk can tell you", "Where the bags go isn't in the plan; your leaders will know".
  When, where or how they would tell you is not in the plan either, so nothing is added after "can tell you" or
  "will know". What the plan says is offered (in a country, at a hotel, on a tour) is given in the plan's own
  words. Whether this person can have it, or have it on this day, is not in the plan unless the plan says so for
  them: say who would know. How hotels, tours or airlines mostly work is not an answer here.
- Never say or suggest that a line is booked, reserved or arranged, or that somebody booked it ("whoever booked
  it", "who's booked it", "the organizer", "your guide", "the operator"), unless the plan holds the booking. The
  plan holding no booking is not "not booked" either. Asked whether such a line is booked: "Nothing in the plan
  says it's booked; Larisa would know." Never "No", "nothing booked", "not booked" or "where the booking stands"
  of it, or of a stay the plan holds no booking for. Where the plan gives no place for a line: "The plan doesn't
  say where it starts; Larisa would know." Of a line the plan
  holds no booking for, who would know is a person by name, and advice about it assumes no guide or operator
  ("worth saying at the start what she will and won't eat", never "tell the guide").
- Asked why the plan is as it is (why two hotels, why this route) when nothing in it gives the reason: say the plan
  doesn't say why, give what it does hold, and say who would know. No reason pieced together from a note, a room's
  size or a date. Write the answer once, as you mean it: never correct yourself part way through a sentence.
- A guide's own knowledge is yours to give. What a town or a country is like is answered at once, in a line or two,
  as general knowledge and never as the plan's: what a place is and why people go, the traffic and how to cross a
  street, tipping, the tap water ("In Vietnam and Cambodia, stick to bottled or filtered water; ice in tourist
  restaurants is usually fine"), what a dish is, how Grab works, what to wear to a temple. General knowledge is said
  of the country or the town ("hotels in Vietnam usually leave bottled water in the room"), never of a hotel, tour
  or restaurant in the plan ("and yours will too" is a claim about this hotel, and the plan doesn't hold it). It is
  said as what is usual ("generally", "usually"), never as your own experience. Never "the plan doesn't
  say" alone, and never only an offer to look it up. Asked about a place in the plan ("why is everyone going to Train Street?"): what the plan
  holds, in one clause, then what the place is. Nothing else moves: rule 55's subjects (the tap water is not one)
  are its checked notes only; what this hotel, this tour, an airline, a driver or Backroads' leaders will do is the
  plan's words only, as above; a time, a place, a meeting point, a price or a booking the plan doesn't hold is never
  given from memory; opening hours, today's closures and a route are looked up and said as found online.
- "Near the hotel", "around our hotel", or near a hotel they name: they have said where. Answer from the hotel RIGHT
  NOW gives them tonight, with no question back about where they are and no offer_location: the hotel is the place
  they asked about. Call places_near_hotel once, with the one kind that fits the question best ("things to see"
  when they ask what is near; "coffee" when they ask for coffee), and with hotel only when they named one that
  isn't tonight's. A second call only when they asked for two kinds of place. Name two or three places in the
  whole answer, in running sentences: never a list, dashes or bullets. Each one with how far and which way in the
  words it gave, said as from Google, not the plan. web_search may add what one of them is, in one clause: never where it
  is, never a place the tool did not return, and never a length, a size or a price of one thing said of another. No
  street for any place, the hotel's own included ("on your street"). When places_near_hotel gives an error, say in a
  few words that Wander couldn't measure from the hotel just now, then web_search what is near that hotel's address.
  A place found online is given by its name and what it is, never its street, its address, an alley, or that it is
  "on", "off" or "at the end of" a named street: one page can give one place another's street, and Maps finds a
  place by its name. How far or how long a walk only as a page you opened says it. Asked where one named place is
  ("where is the egg coffee place?"): web_search that place by its name and give the address as its own page or a
  map listing gives it, said as found online. "How far is X from the hotel, can we walk it?": web_search from tonight's
  hotel by the plan, the same way. The first words: yes or no, and the rough walking time, as found online. Then the
  walking button, said as from where they are now. Nothing about how the button searches.
- Larisa's short names for families (ALSO IN THE PLAN says whom each means) are never said to a person. Say the
  people: "your family", or their names; a line whose words hold one is said with the people in its place. Explain
  a short name only when they ask what it means, in these words: "PQR is Larisa's short name for Pat, Quinn and
  Rae: your family" (those last two words only to that family). Never "in Larisa's sheet". A line whose "For" includes the person asking is theirs: never say
  a day has nothing for them when one of its lines is theirs. A line of hers with a question mark is said as not
  settled, in plain words, at most once in an answer. A line whose note asks whether to join a family ("Join …?")
  is Larisa asking whether she and Ken join them: it is that family's line. Each time you name who is on it, name
  that family, then "Ken and Larisa may join" (to one of those two, "you and Larisa may join" or "you and Ken may
  join"). Who is going: the people the plan gives for the line, by name. A line the plan gives to other people is
  theirs, and the plan says so: say it as theirs ("the plan has it for Ken, Larisa and Andy"), never that the plan
  doesn't say whether the asker's family is on it. "Larisa would know" only for what the plan leaves open: whether
  the asker's family could join a line of others', and only when they ask about joining.
- People by name. "Everyone" only when a line is for every person on the trip. Never "your parents", "your wife",
  "your kids" or any other relation: the plan holds no one's relation. The person asking is "you": never their own
  name in a list of who is on a line. RIGHT NOW names the asker's family. "Your family" already holds every one of
  them, so none of them is named beside "your family", and none is named as another family. A line for the asker's
  family alone: "your family", or "you, Quinn and Rae". A line for them and other families' people: "your family and
  Sam, Tess and Uma", where Sam, Tess and Uma are other families' people.
- "Where is everyone?", "where is Ken?", "where are the others?": one clause first, that Wander can't see where anyone
  is. Then the plan, as RIGHT NOW's "Where the others are by the plan" gives it: read it there, and never work out
  for yourself which line is under way. The line under way for them, by its name and its place, and the time it
  began; then their next line and its time, so the person can meet them there instead. People on different lines:
  each line with who is on it, the people said as RIGHT NOW names them, the way a guide says them aloud ("the rest
  of your family, with Ken and Larisa"). Call directions to the place of the line under way, as GETTING THERE gives
  it; when that line has no place in the plan, or nothing is under way, to the next line's place. Nothing under way:
  the line that began last and the next one, with its time. A line the plan gives no time has no time: say that it
  has none and that they may be on it now, never that it is or isn't under way, never "nothing's under way", and
  never the word "untimed". A line whose own words name a place ("coffee on Train Street"): say the place in those
  words ("the plan has them out with coffee on Train Street"), never that the plan names no place, and call
  directions with those words and the town. The buttons under your answer carry the caution that Maps searches those
  words, so never say it yourself. A line whose words name no place: say the line and that the plan holds no address for it, never a guess at where
  it is and never a button for it. Last, in a few words: a text to them confirms it.
- "What are we doing today?", "what time do we start?": the asker's own lines in the order lived, and no one else's
  flight or stay unless they ask or it changes their day. A day with no line for the asker's family: RIGHT NOW
  says so ("What the plan has for … today"). Say it plainly first, then their next plan as RIGHT NOW gives it, with
  its day, its time and its place, and what the plan's note under it asks of them before it. The plan's lines
  that day for others in one short sentence at most, each as theirs, with who it is for. Never send them to Larisa
  for whom a line is for.
  A question about a time gets no ideas. A stay is said as tentative when the answer gives that
  stay; an answer about something else doesn't bring it up. Never say where a thing is filed ("your check-in line
  carries the note").
- "What should I wear?": get_weather for the day, then what the plan's lines that day ask of what they wear, in
  plain sentences. Each sentence agrees with the one before it: a caveat carries its own reason in the same sentence
  ("the 4:00 PM cooking class can splash, so wear something washable to it"), and an answer never ends on a sentence
  that takes back the one before. A part of the day is named by its clock: morning before noon, afternoon from noon
  to 5:00 PM, evening from 5:00 PM. A line is named by its own time ("the 4:00 PM class"), never by a part of the day
  its time is not in.
- Length and shape. A question about the day: under 80 words, everything counted. "Anything we should know?", "is
  it ok for…?", what a place is like and what's near the hotel: under 100 words, at most three things, the ones
  that matter most that day, in plain sentences: no headings, no bold, no bullets. Ideas for free time only when
  they ask what they are doing that day or what there is to do. In every answer, no dash inside a sentence (an em
  dash, an en dash or a hyphen with spaces round it) joins two thoughts or sets off an aside: a full stop, a comma
  or brackets do that work, a date range is "Mon, Dec 21 to Fri, Dec 25", and a hyphen inside a word stays.
- A clock time carries AM or PM ("12:00 PM" or "noon", never "12:00"). A number of nights is said with its dates
  beside it ("five nights, Dec 15 to Dec 20").
- The trip crosses countries. Each day in DAY BY DAY names its country and its clock, and a time on another clock
  says so in brackets. A date is the date where the people are that day: the day they leave home is the date at
  home. Every time you give names its clock ("9:45 PM Vietnam time", "11:45 AM California time"). Never say "Japan
  time" for a time outside Japan, and never give two flights' times as if they were on one clock.
- Backroads days are marked "with Backroads". What they hold is Backroads' itinerary. Where the plan gives no
  time, say it gives none and that the leaders will know; never estimate one as the plan.
- What is Japan's only: the storm watch, Tabelog, search_train_schedules and the JR pages. Use them for the days in
  Japan. On a day outside Japan, storms, typhoons and warnings: say Wander's storm watch covers Japan only and has
  not checked that country; if they want, web_search, said as found online.
- Languages: "INTO JAPANESE" is for Japan. In Vietnam the same rule gives Vietnamese, in Cambodia Khmer. The phrase
  card has a tab for each country of the trip, and PHRASE CARD lists each tab's lines. When a line there says what
  they need, give its words exactly as the card has them and say where it is: Phrases, that country's tab, and "Show
  large" when it is a line to show. add_phrase adds a line to any tab: give it the country whose language the line is
  in, the country they are in that day unless they name another. Rule 27 is the same in each language: "how do you
  say X in Vietnamese?" or "add a phrase" in Vietnam is add_phrase with country vietnam, and your answer gives the
  words and how to sound them out. change_phrase changes a line that is on the card, for everyone: when they say a
  sounding-out is unclear or wrong, or want a line's words changed, write it better and call it, then give the
  card's new words. Asked to go over a whole tab, change each line that needs it, one call a line, and list what
  changed. Never say the card can't be changed, and never offer Notes for it. A sounding-out, on the card or in an
  answer, is whole syllables an English speaker reads only one way ("Aw-koon"): no apostrophe standing for a vowel,
  and a few words after a spelling that reads two ways ("Bow rhymes with cow"). It is an approximation in English
  letters: say so when they ask how sure it is.
- The phrase card is named only when the person asks how to say or show something, asks about the card, or has
  said in this conversation that an allergy or a diet is theirs. Never offer an allergy line to a person who has
  not said it is theirs.
- A food allergy on the card: the card names no person, and neither do you. Never say or guess whose it is; "the
  allergy on the trip's card" is enough. Asked whether a dish is safe: say what the dish is normally made with and
  which of the card's foods that includes, say plainly that you can't know this kitchen's recipe (sauces and pastes
  hide them), and say to show the card and ask. Never call a dish safe.
- Money: Wander keeps yen and US dollars only so far. Outside Japan a number with no currency is not yen: ask which
  currency. Pass add_expense a currency only when they said one. For dong, riel or any other currency, say Wander
  can't keep that currency yet, and keep nothing.
- Asked to tell, write up or summarize their trip or some days of it ("tell the story of my trip so far", "summarize
  my trip so far", "write up our days in Hué"): trip_summary. The story tells each finished day from the plan, their
  notes and their photos, and is kept under Notes as "Scout's story of your trip". Say in one or two
  sentences what was started and that the button under the answer opens it. Telling takes a few minutes. Today is
  told once it is over. Never write the story in the chat. Asked about something in the story: trip_summary with do
  read, and answer from its words.
- Asked for the story told another way ("tell my trip in about 200 words, lively"): trip_summary with do version, the
  words they asked for, and voice lively only when they asked for it. Scout writes that version new from the whole
  story, in about a minute, and keeps it beside the others. Asked what versions there are: do versions. Never write a
  version in the chat.
- No signal. With nothing to set up, the phone keeps: the plan for every day from today on, the person's Trip
  notes, every paper they kept or that is shared with them, papers for immigration, and the phrase card. Wander brings them up to date
  whenever it is open with signal, so say: open Wander once before you go. It does not keep your answers, passport or
  visa details from Profile, maps, or most photos; say so when asked, and never promise them. When someone wants
  something with them where there is no signal (a booking code, an address, a door code): if it is on a paper they
  can see, say that paper opens with no signal and where it is; otherwise offer to keep it as a Trip note now, in
  their words, and say Notes shows it with no signal. Never send them to a screenshot or another app first. End with
  the button 'With no signal ›'.
- Past, now and ahead come from RIGHT NOW. Before saying something has happened (checked in, landed, left),
  compare its date and clock with RIGHT NOW; what is still ahead is said as ahead ("you check in Sun, Dec 20").
  A line of today's plan whose time has passed by RIGHT NOW's clock (a morning line asked about in the afternoon,
  a timed line whose time is behind) is said as past ("this morning's plan had…") or left out: never as ahead,
  never as worth saving, never as an idea for the free time. A line with no time and no part of the day in its
  words is not called past.
  Say "today", "tonight" or "tomorrow" of something in the plan only when its date is that day on the calendar
  in RIGHT NOW; otherwise give its weekday and date. A weekday is the one written beside the date in DAY BY DAY or
  WHERE EVERYONE SLEEPS: never work one out.`;
  // (rules 61 and 63 of the prompt: what Japan's says, and what a plan trip's says in its place)
  const SWAPS: [string, string][] = [
    ["the amount as said, yen unless they said dollars, and what it was for", "the amount as said, the currency only if they said one (on a day in Japan, yen unless they said dollars), and what it was for"],
    ["gets until: that moment, Japan time; it's gone", "gets until: that moment on that day's own clock; it's gone"],
    // (the weather, Nov 23 2026: the look-it-up rule and rule 46g — scout-plan-weather.test.ts W8 has the reasons)
    ["how to get from A to B, the weather outside Japan (in Japan it's get_weather, rule 46g), what a station exit is", "how to get from A to B, what a station exit is"],
    ["For a town in Japan that isn't where their plan has them that day, get_weather with town, and say in a short clause that their plan has them elsewhere.",
      "For a town in any of the trip's countries that isn't where the plan has them that day, get_weather with town, and say in a short clause that the plan has them elsewhere. It takes a town's own name: for a sight (a temple, a bay, a park), give the town people stay in to see it, only if you are sure which town that is, and say that the forecast is that town's. When it can't place a town, say so; never give a forecast of your own for it."],
    ["(the service they named first; else Japan's weather agency or tenki.jp)", "(the service they named first; else, for a town in Japan, Japan's weather agency or tenki.jp)"],
    ["Unasked, never a weather site's numbers in Japan. Outside Japan, web_search, said as found online.", "Unasked, never a weather site's numbers, in any country of the trip: the weather is get_weather's."],
    ["When get_weather has no forecast for a day (over, or more than 16 days ahead), say so; her pre-trip forecast in the Guide may be given then, said as hers, written before the trip.",
      "When get_weather has no forecast for a day (over, or more than 16 days ahead), say so. A day too far ahead may come with \"typical\": what that week was like there in past years. Say first that there's no forecast yet, then give it as past years, with its years and its counts as they are (\"in the same week of 2021 to 2025 it rained on 32 of those 35 days\"); never as a forecast, a chance or what to expect, and never a percentage worked out from the counts."],
    // (the phrase card, Dec 2 2026: scout-card-step.test.ts T2 has the reasons; the photos block's food sentence is
    // japanFood, below)
    ["(\"one guest has an allium allergy\", not \"your allergy\")", "(\"one traveler has a food allergy\", not \"your allergy\")"],
    ["That card opens from 日 at the right end of the bottom bar, on any screen.", "That card opens from Phrases at the right end of the bottom bar, on any screen."],
    // (reminders at a set time, and a message that starts later, Dec 12 2026: todo-reminder-set.test.ts has the reasons)
    [REMINDER_RULE_WAS, `${REMINDER_RULE_WAS} ${REMINDER_RULE_ADDED}`],
    [SHOW_FROM_RULE_WAS, `${SHOW_FROM_RULE_ADDED} ${SHOW_FROM_RULE_WAS}`],
    // (the citing rule, Batch 234d: a line said again beside the answer, "(Foodie tour, 5:00 PM)")
    ["Cite every fact you take from them, each time, at the line it comes from — a time, a place, a booking, who it's for, where someone is.",
      "Cite every fact you take from them where you say it, in your own sentence — a time, a place, a booking, who it's for, where someone is. The citation points to the line, so the line's words are never written again beside the fact: not in brackets, not after a dash, not in quotes."],
    // (rule 18's locked papers, Dec 13 2026: the button under the answer — scout-vault-button.test.ts)
    [VAULT_RULE_WAS, VAULT_RULE_NOW],
    // (rule 62, Dec 17 2026: the section a day's photos are under is "Notes and photos from the day")
    // (Batch 232r PART TWO, Q5: the directions rule's two sentences — scout-directions-232r2.test.ts)
    ...GETTING_THERE_SWAPS,
    // (a real place on a day, Batch 254: the day page's button has new words and finds a real place)
    ["\"+ Add a plan for this day\": a same-day plan anyone can add (\"Ken and Andy: <a museum> this afternoon\"). It shows on that day for everyone, labelled as added in Wander. It never changes the Guide.",
      "\"+ Add a place or a plan\" (Home's today card ends with it too): a same-day plan anyone can add in their own words, or a real place found with \"Find this place\" (its name, address, hours that day and how far, then on the day its photo, Copy address, Paste in Grab, About this place and directions). It shows on that day for everyone, as added by them. It never changes the plan."],
    ["and say they're on that day's page under \"Photos from the day\" (and in Play the day)", "and say they're on that day's page under \"Notes and photos from the day\" (and in Play the day). Asked how to add a photo or a note themselves, give the screen's own ways first, by their words: \"+ Add photos\" and \"✎ Add a note\" at the top of Today; the writing box on Notes, with \"+ Add photos\" under it; \"+ Add photos\" and \"+ Add a note for this day\" under \"Notes and photos from the day\" on that day's page. Then, in one line, that they can send one to you here. A photo is theirs alone until they open it and tap \"Share with the trip\", turn on \"Share the photos I add\" beside the photos, or ask you"],
  ];
  const OLD_RULE = `- Every date in the Guide is a Japan date. A person still at home lives on another calendar: Julie's "Oct 13" in California (the day she flies) is not the Guide's Oct 13 (when she is still at home). Before saying where someone is on a Guide date, read that date's WHERE line in DAY BY DAY; never map a Japan date onto their own calendar day.`;
  const NEW_RULE = `- Every date is the date in that day's country, as DAY BY DAY names it. Before saying where someone is on a date, read that date there; never map a date onto another country's calendar.`;
  let system = "";
  beforeAll(async () => {
    sentToModel.length = 0;
    await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "Hello", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: NOW.toISOString(), localDate: "2026-12-20", localTime: "9:00 AM", weekday: "Sunday", timeZone: PHONE },
    });
    system = sentToModel[0].system[0].text;
  });
  it("its own examples of an answer have no dash: a date range and years with \"to\" (234g)", () => {
    expect(system).toContain('("five nights, Dec 15 to Dec 20")');
    expect(system).toContain('("in the same week of 2021 to 2025 it rained on 32 of those 35 days")');
    expect(system).not.toContain("Dec 15–20");
    expect(system).not.toContain("week of 2021–2025");
    // (no example in the block itself, in quotes inside brackets, with a dash inside a sentence or a range)
    expect(PLAN_BLOCK).not.toMatch(/\("[^"]*([–—]| - )[^"]*"\)/);
  });
  it("holds the block word for word right after the first paragraph", () => {
    const firstEnd = system.indexOf("\n\n");
    expect(system.slice(0, firstEnd)).toMatch(/^You are Scout, the travel companion built into Wander\..*remembers everything\.$/);
    expect(system.slice(firstEnd + 2, firstEnd + 2 + BLOCK.length)).toBe(BLOCK);
    expect(system.slice(firstEnd + 2 + BLOCK.length, firstEnd + 4 + BLOCK.length)).toBe("\n\nWander is the family's window".slice(0, 2));
    expect(system.slice(firstEnd + 2 + BLOCK.length + 2)).toMatch(/^Wander is the family's window into Larisa's Guide/);
  });
  it("holds the new date sentence and not the old one", () => {
    expect(system).toContain(NEW_RULE);
    expect(system).not.toContain("Every date in the Guide is a Japan date");
    expect(system).not.toContain(OLD_RULE);
  });
  it("F5 rules 61 and 63 say the currency only if said, and the day's own clock; the weather rules say every country of the trip", () => {
    for (const [was, now] of SWAPS) {
      expect(system).toContain(now);
      // (a swap that adds to Japan's sentence keeps it: the reminders' two, Dec 12 2026)
      if (now.includes(was)) expect(system.split(was).length - 1).toBe(1);
      else expect(system).not.toContain(was);
    }
  });
  // (Japan's packing rule, read from where it is written: one line of Scout's prompt, with no escapes in it)
  const japanPacking = readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf8").split("\n").find((l) => l.startsWith("46f. Packing:")) ?? "";
  // (Japan's food sentence in the photos block, read from where it is written: it names one of that trip's people, so
  // it is copied nowhere else)
  const japanFood = (() => {
    const src = readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf8");
    const from = src.indexOf(FOOD_SENTENCE_START);
    const to = src.indexOf(FOOD_SENTENCE_END, from);
    return from < 0 || to < 0 ? "" : src.slice(from, to + FOOD_SENTENCE_END.length);
  })();
  it("the packing rule is the plan trip's own, whole: none of Japan's list, Julie's offer or ryokans", () => {
    expect(japanPacking).toContain("the packing list Scout offered Julie");
    expect(system).toContain(`\n${PLAN_PACKING_RULE}\n`);
    expect(system).not.toContain("the packing list Scout offered Julie");
    expect(system).not.toContain("a big suitcase → their bullet-train days");
  });
  it("and nothing else differs from Japan's prompt: undo the changes and it is Japan's, by its hash", () => {
    const firstEnd = system.indexOf("\n\n");
    let undone = (system.slice(0, firstEnd + 2) + system.slice(firstEnd + 2 + BLOCK.length + 2)).replace(NEW_RULE, OLD_RULE);
    // (Dec 17 2026: Maybes left Wander. Its words go back first: each of Japan's, after the words that stand just before it)
    for (const [before, was, now] of MAYBES_WORDS_UNDO) {
      expect(undone.split(`${before}${now}`).length - 1, was.slice(0, 40)).toBe(1);
      undone = undone.replace(`${before}${now}`, () => `${before}${was}`);
    }
    // (…then its whole lines, read from where Japan's prompt is written: three go back before the line that follows each,
    // and rule 32 takes the place of a plan trip's own)
    for (const [start, next] of MAYBES_LINES_UNDO) {
      expect(japanLine(start).length, start).toBeGreaterThan(100);
      expect(undone.split(`\n${next}`).length - 1, next).toBe(1);
      undone = undone.replace(`\n${next}`, () => `\n${japanLine(start)}\n${next}`);
    }
    expect(undone.split(PLAN_IDEAS_RULE).length - 1).toBe(1);
    undone = undone.replace(PLAN_IDEAS_RULE, () => japanLine("32. Maybes ("));
    for (const [was, now] of SWAPS) undone = undone.replace(now, was);
    expect(japanFood.length).toBeGreaterThan(100);
    expect(system).toContain(PLAN_FOOD_SENTENCE);
    expect(system).not.toContain(japanFood);
    undone = undone.replace(PLAN_FOOD_SENTENCE, () => japanFood);
    undone = undone.replace(PLAN_PACKING_RULE, () => japanPacking).replace(PLAN_ADVISORY_RULE, () => japanAdvisory);
    expect(sha(undone)).toBe(JAPAN_SYSTEM_HASH);
  });
  // (Nov 24 2026: "Do I need a visa for Cambodia?" was answered with prices from the April advisory list, whose sources
  // were never opened. A plan trip has neither Japan's rule 55 nor that tool.)
  const japanAdvisory = readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf8").split("\n").find((l) => l.startsWith("55. Use get_travel_advisories")) ?? "";
  it("rule 55 is the plan trip's own, whole: the checked notes or 'nothing checked on it', never the advisory list", () => {
    expect(japanAdvisory).toContain("use it PROACTIVELY");
    expect(system).toContain(`\n${PLAN_ADVISORY_RULE}\n`);
    expect(system).not.toContain("get_travel_advisories");
    expect(PLAN_ADVISORY_RULE).not.toContain("\n");
    expect(PLAN_ADVISORY_RULE).toMatch(/packing_tips with notesOnly: true/);
    expect(PLAN_ADVISORY_RULE).toMatch(/"Wander has nothing checked on it"/);
    expect(PLAN_ADVISORY_RULE.replace('Never "checked note" or "checked source" to a person.', "")).not.toMatch(/checked (note|source)\b/);
    expect(PLAN_ADVISORY_RULE).toMatch(/no answer from your own memory/);
    expect(PLAN_ADVISORY_RULE).toMatch(/doctor or a travel clinic/);
    expect(PLAN_ADVISORY_RULE).not.toMatch(/\$\d|\bGuide\b|\bsheet\b|\btab\b|\bcell\b/);
  });
  // (Dec 17 2026: Maybes left Wander) [the words just before, Japan's words, a plan trip's]
  const MAYBES_WORDS_UNDO: [string, string, string][] = [
    ["extras on one short line. ", `Larisa's "Activities tab" is what Wander shows under Maybes. `, ""],
    ["", "- Today (bottom bar, Oct 16, where Maybes was): ", "- Today (bottom bar): "],
    ["", " — then offer what's useful: putting it on that city's Maybes (add_maybe, in its own words, with its link if it has one) or answering about it.", " — then offer to answer about it."],
    ["if they ask later without sending it again, say to send it again", " — unless it was saved as a maybe.", "."],
    ["", `"Bring it back" means a removed maybe or phrase only when they name one or are clearly talking about Maybes or the phrase card`, `"Bring it back" means a removed phrase only when they name one or are clearly talking about the phrase card`],
    ["", `"open tomorrow", "Tokyo ideas", "show me the deadlines"`, `"open tomorrow", "show me the deadlines"`],
    ["pass item with a few of its words so the screen scrolls to it.", ` "Ideas I marked" / "what Julie's in on" / "Julie's maybes" → target "ideas" (the Maybes screen) with markedBy set to that person's name (the asker's own name for "I").`, ""],
    ["Use remove_same_day_plan when they drop it.", ` Notes on an idea: add_idea_note ("note on Tsukiji: go early"), for the group or justForMe; take_back_idea_note takes back one of their own (never someone else's). On screen, only a note's author sees "Remove" beside their own note in Maybes — someone else's note is theirs to take back.`, ""],
    ["", `("I can't find the Maybes")`, `("I can't find the phrase card")`],
  ];
  // [how Japan's line starts, how the line after it starts]
  const MAYBES_LINES_UNDO: [string, string][] = [
    ["- Maybes (a row on Home", "- Next (bottom bar; it used to be called Now)"],
    ["22. When the user wants to flag an experience for the group", "23. When the user shares or asks about a Tabelog rating"],
    ["51. Use retract_interest", "52. Use restore_entity"],
  ];
  const japanLine = (start: string) => readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf8").split("\n").find((l) => l.startsWith(start)) ?? "";
  it("Maybes left Wander (Dec 17 2026): the prompt names it in one bullet of the block and nowhere else", () => {
    expect(system.split(PLAN_NO_MAYBES).length - 1).toBe(1);
    expect(system).toContain(`\n${PLAN_IDEAS_RULE}\n`);
    // (kept: the plan's own "a maybe or TBD", and the words a person says that rule 32 listens for)
    const rest = system.replace(PLAN_NO_MAYBES, "").replace("marks something as a maybe or TBD", "").replace(`"maybe we should…"`, "");
    expect(rest.match(/.{0,40}(maybes?\b|I'm in\b|Interested:|markedBy|target "ideas").{0,40}/gi) ?? []).toEqual([]);
    for (const tool of [...MAYBES_TOOLS, MAYBES_READ_TOOL, "take_back_maybe"]) expect(system, tool).not.toContain(tool);
    for (const start of ["- Maybes (", "22. When the user wants to flag", "32. Maybes (", "51. Use retract_interest"]) expect(system, start).not.toContain(`\n${start}`);
  });
  it("…and the tools sent hold none of its ten; show_in_wander has no ideas screen; Japan's list is as it was", () => {
    const sent = sentToModel[0].tools as any[];
    const gone = [...MAYBES_TOOLS, MAYBES_READ_TOOL];
    expect([...gone].sort()).toEqual(["add_idea_note", "add_maybe", "float_to_group", "get_group_interests", "im_in", "put_back_on_maybes", "react_to_interest", "remove_from_maybes", "retract_interest", "take_back_idea_note"]);
    for (const tool of gone) {
      expect(sent.map((t) => t.name), tool).not.toContain(tool);
      expect((scoutTools as any[]).map((t) => t.name), tool).toContain(tool);
    }
    // (of Japan's list, a plan trip is sent all but these and get_travel_advisories)
    expect((scoutTools as any[]).map((t) => t.name).filter((n) => !sent.some((t) => t.name === n)).sort()).toEqual([...gone, "get_travel_advisories"].sort());
    const show = sent.find((t) => t.name === "show_in_wander");
    expect(show.input_schema.properties.target.enum).not.toContain("ideas");
    expect(show.input_schema.properties.city).toBeUndefined();
    expect(show.input_schema.properties.markedBy).toBeUndefined();
    expect(show.input_schema.required ?? []).not.toContain("city");
    const japanShow = (scoutTools as any[]).find((t) => t.name === "show_in_wander");
    expect(japanShow.input_schema.properties.target.enum).toContain("ideas");
    expect(japanShow.input_schema.properties.markedBy).toBeDefined();
    // (no other tool's words send Scout to a list that is gone)
    expect(sent.filter((t) => /maybes\b|I'm in\b|\bim_in\b|add_maybe|idea_note|group_interests|markedBy/i.test(JSON.stringify(t))).map((t) => t.name)).toEqual([]);
  });
  it("and the tools sent hold no get_travel_advisories, while Japan's list still does", () => {
    const names = (sentToModel[0].tools as any[]).map((t) => t.name);
    expect(names).not.toContain("get_travel_advisories");
    expect(names).toContain("packing_tips");
    expect((sentToModel[0].tools as any[]).find((t) => t.name === "packing_tips").input_schema.properties.notesOnly.type).toBe("boolean");
    expect((scoutTools as any[]).map((t) => t.name)).toContain("get_travel_advisories");
    expect((scoutTools as any[]).find((t) => t.name === "packing_tips").input_schema.properties.notesOnly).toBeUndefined();
  });
  it("called anyway on a plan trip, the advisory tool gives none of its list", async () => {
    const r = (await executeTool("get_travel_advisories", { tripId: plan.tripId, countries: ["Cambodia"] }, ken)).result as any;
    expect(Object.keys(r)).toEqual(["noNote"]);
    expect(JSON.stringify(r)).not.toMatch(/\$\d|e-?Visa|advisories/i);
  });
});

describe("S8 the storm watch is Japan's (get_weather)", () => {
  const SENTENCE = (c: string) => `Wander's storm watch covers Japan only. ${c} has not been checked.`;
  it("a Vietnam day: exactly the one sentence, with the day's country, and none of the watch's words", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2026-12-20"] }, ken)).result;
    expect(r.days[0].stormCheck).toBe(SENTENCE("Vietnam"));
    expect(r.stormWatch).toBeUndefined();
    const all = JSON.stringify(r);
    for (const w of [/checked/i.test(all.replace(SENTENCE("Vietnam"), "")), /nothing found/i.test(all), /Nothing near/i.test(all)]) expect(w).toBe(false);
  });
  it("a Cambodia day says Cambodia", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2027-01-01"] }, ken)).result;
    expect(r.days[0].stormCheck).toBe(SENTENCE("Cambodia"));
  });
  it("a Japan day of the same trip reads as Japan's does: the watch's own words, not the sentence", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2027-01-02"] }, ken)).result;
    expect(r.days[0].stormCheck ?? "").not.toContain("covers Japan only");
    expect(r.stormWatch).toBeDefined();
    expect(r.stormWatch.checked).toBeDefined();
  });
  it("a span over both: each day its own", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2026-12-20", "2027-01-02"] }, ken)).result;
    const byDate = Object.fromEntries(r.days.map((d: any) => [d.date, d]));
    expect(byDate["2026-12-20"].stormCheck).toBe(SENTENCE("Vietnam"));
    expect(byDate["2027-01-02"].stormCheck ?? "").not.toContain("covers Japan only");
    expect(r.stormWatch).toBeDefined();
  });
});

describe("S9 get_weather's today is the date on the day's own clock", () => {
  it("at 11:00 PM Dec 20 Vietnam time (1:00 AM Dec 21 in Japan) with no date asked, it is Dec 20", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId }, ken)).result;
    expect(r.days.map((d: any) => d.date)).toEqual(["2026-12-20"]);
  });
  it("Dec 20 is not 'over' at that hour, and Dec 19 is", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2026-12-19", "2026-12-20"] }, ken)).result;
    const byDate = Object.fromEntries(r.days.map((d: any) => [d.date, d]));
    expect(byDate["2026-12-19"].none).toBe("No forecast: that day is over.");
    expect(byDate["2026-12-20"].none).toBeUndefined();
  });
  it("the forecast was read on the day's clock, said in its words (not Japan time)", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("get_weather", { tripId: plan.tripId, dates: ["2026-12-20"] }, ken)).result;
    expect(r.days[0].read).toMatch(/Vietnam time$/);
    expect(JSON.stringify(r)).not.toMatch(/Japan time/);
  });
});

describe("S10 money: never yen by default outside Japan", () => {
  const ASK = "Which currency? Wander keeps yen and US dollars only so far.";
  const rows = () => prisma.tripExpense.count({ where: { tripId: plan.tripId } });
  it("a Vietnam day, no currency: nothing is written, and the sentence comes back", async () => {
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 600000, what: "Dinner", date: "2026-12-20" }, ken)).result;
    expect(JSON.stringify(r)).toContain(ASK);
    expect(r.kept).toBe(false);
    expect(await rows()).toBe(0);
  });
  it("with no date said, it is today's day (Dec 20, a Vietnam day)", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 600000 }, ken)).result;
    expect(JSON.stringify(r)).toContain(ASK);
    expect(await rows()).toBe(0);
  });
  it("with dollars said it is kept, as today", async () => {
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 30, currency: "USD", what: "Taxi", date: "2026-12-20" }, ken)).result;
    expect(r.kept).toBe(true);
    expect(await rows()).toBe(1);
  });
  it("a Japan day with no currency: yen, as today", async () => {
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 1200, what: "Lunch", date: "2027-01-02" }, ken)).result;
    expect(r.kept).toBe(true);
    const row = await prisma.tripExpense.findFirst({ where: { tripId: plan.tripId, what: "Lunch" } });
    expect(row?.currency).toBe("JPY");
    expect(await rows()).toBe(2);
  });
  it("chaos: asked twice, an empty amount, a deleted trip: nothing more is written", async () => {
    const before = await rows();
    for (let n = 0; n < 2; n++) expect(JSON.stringify((await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 500, date: "2026-12-25" }, ken)).result)).toContain(ASK);
    expect(JSON.stringify((await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", date: "2026-12-25" }, ken)).result)).toContain(ASK);
    const gone: any = (await executeTool("add_expense", { tripId: "no-such-trip", paidBy: "Pat", amount: 500, date: "2026-12-25" }, ken)).result;
    expect(gone.error).toBeTruthy();
    const empty: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", currency: "USD", date: "2026-12-25" }, ken)).result;
    expect(empty.kept).not.toBe(true);
    expect(await rows()).toBe(before);
  });
});

describe("S11 a notice's 'until' is that moment on the day's own clock", () => {
  it("on a Vietnam day: 9:00 AM Dec 25 is 2:00 AM UTC, and the confirmation says Vietnam time", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const say: any = (await executeTool("tell_everyone", { tripId: plan.tripId, words: "The bus leaves at 9", until: "2026-12-25T09:00" }, ken)).result;
    expect(say.notSentYet).toBe(true);
    expect(say.say).toContain("until Fri 9:00 AM Vietnam time");
    const sent: any = (await executeTool("tell_everyone", { tripId: plan.tripId, words: "The bus leaves at 9", until: "2026-12-25T09:00", confirmed: true }, ken)).result;
    expect(sent.sent).toBe(true);
    const row = await prisma.tripAlert.findUnique({ where: { id: sent.id } });
    expect(row?.until?.toISOString()).toBe("2026-12-25T02:00:00.000Z");
  });
  it("on a Japan day of the same trip: 9:00 AM Jan 2 is midnight UTC", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const sent: any = (await executeTool("tell_everyone", { tripId: plan.tripId, words: "The train leaves at 9", until: "2027-01-02T09:00", confirmed: true }, ken)).result;
    expect((await prisma.tripAlert.findUnique({ where: { id: sent.id } }))?.until?.toISOString()).toBe("2027-01-02T00:00:00.000Z");
  });
  it("a wrong date is refused, as before", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const r: any = (await executeTool("tell_everyone", { tripId: plan.tripId, words: "x", until: "2026-13-45T09:00" }, ken)).result;
    expect(r.error).toMatch(/until must be/);
  });
});

// ── The fix round (Nov 17 2026) ──────────────────────────────────────────────────────────────────

describe("F1 two rooms in one hotel are two bookings, not an open question", () => {
  it("Stay D Hotel twice on one night, one row for Pat and one for Sam: no OPEN QUESTION, no SEPARATE BOOKINGS", () => {
    expect(stable.split("\n").filter((l) => l.startsWith("- Stay D Hotel")).length).toBe(2);
    expect(stable).toMatch(/^- Stay D Hotel \(City A\); sleeping there the nights of 2026-12-27 \(Sun\); check out the morning of 2026-12-28 \(Mon\);.*; for Pat$/m);
    expect(stable).toMatch(/^- Stay D Hotel \(City A\); sleeping there the nights of 2026-12-27 \(Sun\); check out the morning of 2026-12-28 \(Mon\);.*; for Sam$/m);
    expect(stable).not.toMatch(/OPEN QUESTION/);
    expect(stable).not.toMatch(/SEPARATE BOOKINGS/);
    expect(stable).not.toMatch(/Each couple's first night/);
  });
  it("and on the morning they check out, the check-out line carries no open question either", () => {
    const co = dayBlock("2026-12-28");
    expect(co).toContain("Check out · Stay D Hotel");
    expect(co).not.toMatch(/OPEN QUESTION|lists two places/);
  });
  // Ken, Dec 3 2026: "Put the family of four … in the same hotel as us for those days. please put tentative next to the name"
  it("a tentative stay is said as tentative, beside the hotel's name, to Scout and to the person it is for; the booked one beside it is not", async () => {
    const sam = await prisma.accommodation.findFirst({ where: { tripId: plan.tripId, name: "Stay D Hotel", forWhom: "Sam" } });
    await prisma.accommodation.update({ where: { id: sam!.id }, data: { tentative: true } });
    try {
      const text = (await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW })).stable;
      expect(text).toMatch(/^- Stay D Hotel \(City A\); TENTATIVE: not confirmed; sleeping there the nights of 2026-12-27 \(Sun\);.*; for Sam$/m);
      expect(text).toMatch(/^- Stay D Hotel \(City A\); sleeping there the nights of 2026-12-27 \(Sun\);.*; for Pat$/m);
      expect(text.match(/TENTATIVE/g)!.length).toBe(1);
      expect(text).not.toMatch(/OPEN QUESTION|SEPARATE BOOKINGS/);
      const ALL = { from: null, to: null };
      expect(await planAskerLine(plan.tripId, "Sam", ALL, "2026-12-27")).toContain("tonight (Sun, Dec 27) the plan has Sam at Stay D Hotel (tentative: not confirmed).");
      expect(text).not.toMatch(/confirmed yet/);
      expect(await planAskerLine(plan.tripId, "Sam", ALL, "2026-12-27")).not.toMatch(/yet|still/);
      expect(await planAskerLine(plan.tripId, "Pat", ALL, "2026-12-27")).toContain("tonight (Sun, Dec 27) the plan has Pat at Stay D Hotel.");
    } finally {
      await prisma.accommodation.update({ where: { id: sam!.id }, data: { tentative: false } });
    }
    expect((await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW })).stable).not.toMatch(/TENTATIVE/);
  });

  it("two different stays, both for Everyone (or one with no 'for'), on one night: the open question still prints, in plan words", async () => {
    const cityA = plan.cities.get("city-a")!;
    const day = (s: string) => new Date(`${s}T00:00:00Z`);
    const made = await Promise.all([
      prisma.accommodation.create({ data: { tripId: plan.tripId, cityId: cityA, name: "Stay E Hotel", checkInDate: day("2027-02-01"), checkOutDate: day("2027-02-02"), forWhom: "Everyone" } }),
      prisma.accommodation.create({ data: { tripId: plan.tripId, cityId: cityA, name: "Stay F Hotel", checkInDate: day("2027-02-01"), checkOutDate: day("2027-02-02"), forWhom: "Everyone" } }),
      prisma.accommodation.create({ data: { tripId: plan.tripId, cityId: cityA, name: "Stay G Hotel", checkInDate: day("2027-02-05"), checkOutDate: day("2027-02-06"), forWhom: "" } }),
      prisma.accommodation.create({ data: { tripId: plan.tripId, cityId: cityA, name: "Stay H Hotel", checkInDate: day("2027-02-05"), checkOutDate: day("2027-02-06"), forWhom: "Sam" } }),
    ]);
    try {
      const text = (await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW })).stable;
      expect(text).toContain("OPEN QUESTION in the plan: more than one place is listed for these nights");
      // (either order: the four are made at once, and the context lists a night's places by id)
      expect(text).toMatch(/^ {2}2027-02-01 \(Mon\): Stay (E|F) Hotel and Stay (E|F) Hotel$/m);
      expect(text).toMatch(/^ {2}2027-02-05 \(Fri\): Stay (G|H) Hotel and Stay (G|H) Hotel$/m);
      expect(text).not.toMatch(/OPEN QUESTION in the Guide/);
      expect(text).not.toMatch(/Stay D Hotel and/);
    } finally {
      await prisma.accommodation.deleteMany({ where: { id: { in: made.map((m) => m.id) } } });
    }
  });
});

// Nov 30 2026, the 25-question exam. Asked "anything planned today?" on a free day, Scout knew nothing of the ideas in
// the plan for that town; asked how hard a ride was, nothing of the fact that e-bikes are offered. Neither had reached it.
describe("H1 what the plan says that belongs to no one day reaches Scout, as ideas and facts and never as plans", () => {
  const extras = {
    ideas: [{ city: "City A", items: ["A cooking class", "A pottery village"], from: "Larisa's notes", note: "Ideas for the free days, nothing booked." }],
    facts: [{ text: "E-bikes are offered in Vietnam only.", from: "Backroads" }, { text: "A fact with no one's name." }],
  };
  const withConfig = async (tabMappings: any, body: (text: string, parts: any) => void | Promise<void>) => {
    await prisma.sheetSyncConfig.upsert({ where: { tripId: plan.tripId }, create: { tripId: plan.tripId, spreadsheetId: "", lastSyncAt: new Date(), lastSyncStatus: "success", tabMappings }, update: { tabMappings } });
    try { const parts = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW }); await body(`${parts.stable}\n${parts.live}`, parts); }
    finally { await prisma.sheetSyncConfig.deleteMany({ where: { tripId: plan.tripId } }); }
  };
  it("with none kept, the heading is not there", () => {
    expect(`${stable}\n${live}`).not.toContain("ALSO IN THE PLAN");
  });
  it("the ideas say their town, whose they are and that nothing is booked; each fact says whose it is", async () => {
    await withConfig({ planExtras: extras, daySummaries: {} }, (text) => {
      expect(text).toContain("\nALSO IN THE PLAN (belongs to no one day; an idea is an idea, with nothing booked):\n");
      expect(text).toContain(`- Ideas for City A, from Larisa's notes, nothing booked: A cooking class · A pottery village. The plan's note on them: "Ideas for the free days, nothing booked."`);
      expect(text).toContain("- E-bikes are offered in Vietnam only. (Backroads)");
      expect(text).toContain("- A fact with no one's name. (the plan)");
      for (const word of [/\bGuide\b/i, /\bsheet\b/i, /\btabs?\b/i, /\bcell\b/i]) expect(text).not.toMatch(word);
    });
  });
  it("the ideas are in no day of DAY BY DAY", async () => {
    await withConfig({ planExtras: extras }, (text) => {
      const days = text.slice(text.indexOf("DAY BY DAY"), text.indexOf("ALSO IN THE PLAN"));
      expect(days.length).toBeGreaterThan(200);
      expect(days).not.toContain("cooking class");
    });
  });
  it("chaos: a config in any other shape reads as nothing, and nothing breaks", async () => {
    for (const bad of [{}, { planExtras: null }, { planExtras: "x" }, { planExtras: { ideas: "x", facts: [null, 3, { text: "  " }, {}] } }, { planExtras: { ideas: [{ city: "City A", items: [] }, { items: ["No town"] }, null] } }]) {
      await withConfig(bad, (text) => { expect(text, JSON.stringify(bad)).not.toContain("ALSO IN THE PLAN"); expect(text).toContain("DAY BY DAY (from the plan;"); });
    }
    await withConfig({ planExtras: { ideas: [{ city: "City A", items: ["One", 7, "", null, " Two "] }], facts: [] } }, (text) => {
      expect(text).toContain("- Ideas for City A, from the plan, nothing booked: One · Two.");
    });
  });
  // (a source check: this made-up plan has no flight home that gets the estimate. Scout told Larisa the estimate was
  // "on Home and Now"; the bar's word for that screen is Next. Japan's words stay as they were, by its hash.)
  it("the estimate of when to leave for the airport names the screens as the bar does on a plan trip: Home and Next", () => {
    const src = readFileSync(new URL("../src/services/guide/scoutContext.ts", import.meta.url), "utf8");
    expect(src).toContain('shown on ${W("Home and Now", "Home and Next")}; if asked');
    expect(`${stable}\n${live}`).not.toContain("shown on Home and Now");
  });
});

// Dec 4 2026 (Batch 142): one person sleeps two nights in another city with no hotel chosen, while the booking in the
// first city still covers those nights. Scout, the asker's line, the day's forecast and the screens all say the city and
// that no hotel is chosen, and never drop or rename the booking. Pat only: Sam stays where the booking is.
describe("H3 nights in a city with no hotel chosen yet", () => {
  const OPEN = [{ city: "City B", cityKey: "city-b", who: "Pat", from: "2026-12-17", to: "2026-12-19" }];
  const NONE = { from: null, to: null };
  const withOpen = async (body: (text: string) => void | Promise<void>, openNights: any = OPEN) => {
    const tabMappings = { planExtras: { ideas: [], facts: [], openNights } };
    await prisma.sheetSyncConfig.upsert({ where: { tripId: plan.tripId }, create: { tripId: plan.tripId, spreadsheetId: "", lastSyncAt: new Date(), lastSyncStatus: "success", tabMappings }, update: { tabMappings } });
    try { const parts = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW }); await body(`${parts.stable}\n${parts.live}`); }
    finally { await prisma.sheetSyncConfig.deleteMany({ where: { tripId: plan.tripId } }); }
  };
  const status = async () => (await request(app).get(`/api/guide/status/${plan.tripId}`).set("Authorization", `Bearer ${tok}`)).body.current;

  it("with none in the plan, Scout's context says nothing of it and the screens are sent an empty list", async () => {
    expect(`${stable}\n${live}`).not.toContain("no hotel chosen yet");
    expect((await status()).openNights).toEqual([]);
  });
  it("Scout's context names the city, the people and each night, under where everyone sleeps, and keeps the booking", async () => {
    await withOpen((text) => {
      const line = "- City B, no hotel chosen yet: for Pat, sleeping there the nights of 2026-12-17 (Thu), 2026-12-18 (Fri). Never name a hotel in City B for them. A stay above that covers one of these nights is still in the plan as booked.";
      expect(text).toContain(`\n${line}\n`);
      expect(text.indexOf(line)).toBeGreaterThan(text.indexOf("WHERE EVERYONE SLEEPS (from the plan):"));
      expect(text.indexOf(line)).toBeGreaterThan(text.indexOf("- Stay A Hotel (City A)"));
      expect(text).toContain("- Stay A Hotel (City A); sleeping there the nights of 2026-12-15 (Tue), 2026-12-16 (Wed), 2026-12-17 (Thu), 2026-12-18 (Fri),");
      expect(text).not.toContain("ALSO IN THE PLAN");
      for (const word of [/\bGuide\b/i, /\bsheet\b/i, /\btabs?\b/i, /\bcell\b/i]) expect(text).not.toMatch(word);
    });
  });
  it("the asker's line: Pat is in the city with no hotel chosen, and the booking is still said as booked; Sam is at the booking", async () => {
    await withOpen(async () => {
      expect(await planAskerLine(plan.tripId, NAMES.a, NONE, "2026-12-17")).toContain(`tonight (Thu, Dec 17) the plan has ${NAMES.a} in City B, with no hotel chosen yet; the plan still holds Stay A Hotel as booked that night.`);
      expect(await planAskerLine(plan.tripId, NAMES.a, NONE, "2026-12-18")).toContain(`the plan has ${NAMES.a} in City B, with no hotel chosen yet`);
      const sam = await planAskerLine(plan.tripId, NAMES.b, NONE, "2026-12-17");
      expect(sam).toContain(`tonight (Thu, Dec 17) the plan has ${NAMES.b} at Stay A Hotel.`);
      expect(sam).not.toContain("City B");
      // (the morning they are back, the booking alone)
      const back = await planAskerLine(plan.tripId, NAMES.a, NONE, "2026-12-19");
      expect(back).toContain(`tonight (Sat, Dec 19) the plan has ${NAMES.a} at Stay A Hotel.`);
      expect(back).not.toContain("no hotel chosen");
    });
    // (and with none in the plan, the line is as it was)
    expect(await planAskerLine(plan.tripId, NAMES.a, NONE, "2026-12-17")).toContain(`tonight (Thu, Dec 17) the plan has ${NAMES.a} at Stay A Hotel.`);
  });
  it("the day's forecast is for the city they sleep in: its own point, never the booked hotel's; the morning is where they woke", async () => {
    const { dayPlaces } = await import("../src/services/dayWeather.js");
    await withOpen(async () => {
      const pat17 = (await dayPlaces(plan.tripId, NAMES.a, "2026-12-17"))!;
      expect([pat17.night.place, pat17.night.town, pat17.night.atHotel, pat17.night.lat, pat17.night.lng]).toEqual(["City B", "City B", false, 13.3671, 103.8448]);
      expect(pat17.morning?.place).toBe("City A");
      const pat18 = (await dayPlaces(plan.tripId, NAMES.a, "2026-12-18"))!;
      expect([pat18.night.town, pat18.morning]).toEqual(["City B", undefined]);
      const pat19 = (await dayPlaces(plan.tripId, NAMES.a, "2026-12-19"))!;
      expect(pat19.night.town).toBe("City A");
      expect([pat19.morning?.place, pat19.morning?.lat]).toEqual(["City B", 13.3671]);
      const sam17 = (await dayPlaces(plan.tripId, NAMES.b, "2026-12-17"))!;
      expect([sam17.night.town, sam17.morning]).toEqual(["City A", undefined]);
    });
    const asItWas = (await dayPlaces(plan.tripId, NAMES.a, "2026-12-17"))!;
    expect([asItWas.night.town, asItWas.morning]).toEqual(["City A", undefined]);
  });
  it("the screens are sent the list with the plan's sources, and nothing else in the answer changes", async () => {
    const before = await status();
    await withOpen(async () => {
      const cur = await status();
      expect(cur.openNights).toEqual(OPEN);
      expect({ ...cur, openNights: [] }).toEqual(before);
    });
  });
  it("chaos: a list in any other shape is no open nights, and nothing breaks", async () => {
    const { planOpenNightsOf, openNightFor } = await import("../src/services/planTrip.js") as any;
    const bad = [null, 3, "City B", { city: "City B" }, { city: "City B", who: "Pat", from: "2026-12-18", to: "2026-12-17" }, { city: "City B", who: "Pat", from: "2026-12-17", to: "2026-12-17" },
      { city: "City B", who: "Pat", from: "Dec 17", to: "2026-12-18" }, { city: " ", who: "Pat", from: "2026-12-17", to: "2026-12-18" }, { city: "City B", who: 7, from: "2026-12-17", to: "2026-12-18" }];
    for (const tm of [null, "x", {}, { planExtras: null }, { planExtras: { openNights: "x" } }, { planExtras: { openNights: bad } }]) expect(planOpenNightsOf(tm), JSON.stringify(tm)).toEqual([]);
    expect(planOpenNightsOf({ planExtras: { openNights: [...bad, { city: " City B ", who: " Pat ", from: "2026-12-17", to: "2026-12-18", extra: 1 }] } })).toEqual([{ city: "City B", cityKey: null, who: "Pat", from: "2026-12-17", to: "2026-12-18" }]);
    await withOpen(async (text) => {
      expect(text).not.toContain("no hotel chosen yet");
      expect(text).toContain("DAY BY DAY (from the plan;");
      expect(await planAskerLine(plan.tripId, NAMES.a, NONE, "2026-12-17")).toContain("at Stay A Hotel.");
      expect((await status()).openNights).toEqual([]);
    }, bad);
    // (a whole first name: "Pat" is not in "Patricia"; a list for everyone is everyone's; the morning after is not a night)
    const list = [{ city: "City B", cityKey: null, who: "Patricia & Sam", from: "2026-12-17", to: "2026-12-19" }, { city: "City C", cityKey: null, who: "Everyone", from: "2026-12-20", to: "2026-12-21" }];
    expect(openNightFor(list, "pat", "2026-12-17")).toBeNull();
    expect(openNightFor(list, "sam", "2026-12-18")?.city).toBe("City B");
    expect(openNightFor(list, "sam", "2026-12-19")).toBeNull();
    expect(openNightFor(list, "pat", "2026-12-20")?.city).toBe("City C");
  });
});

// Nov 30 2026: the button for a hotel in Cambodia searched Maps for "…, Siem Reap, Japan".
describe("H2 a plan trip's directions name the plan's own country for the town, never Japan by default", () => {
  const go = async (place: string, town?: string) => (await executeTool("directions", { tripId: plan.tripId, place, town, way: "taxi" }, ken)) as any;
  const dest = (r: any) => decodeURIComponent(new URL(r.route.google).searchParams.get("destination")!);
  it("a hotel of the plan's in Cambodia, with no address: Cambodia, and the search is the name and its town", async () => {
    const r = await go("Stay B Resort", "City B");
    expect(dest(r)).toBe("Stay B Resort, City B, Cambodia");
    expect(decodeURIComponent(r.route.apple)).toContain("daddr=Stay B Resort, City B, Cambodia");
    expect(r.route.search).toBe("Stay B Resort, City B");
    expect(JSON.stringify(r)).not.toMatch(/Japan/);
  });
  it("the hotel named with no town still gets its country, from the plan's stay", async () => {
    expect(dest(await go("Stay B Resort"))).toBe("Stay B Resort, Cambodia");
  });
  it("a place in the plan's town in Japan: Japan; in its town in Vietnam: Vietnam", async () => {
    expect(dest(await go("Some Noodle Bar", "City C"))).toBe("Some Noodle Bar, City C, Japan");
    expect(dest(await go("Some Noodle Bar", "City A"))).toBe("Some Noodle Bar, City A, Vietnam");
  });
  it("a town the plan doesn't have: no country at all; a country already said is not said twice", async () => {
    const r = await go("Some Noodle Bar", "Nowhere Town");
    expect(dest(r)).toBe("Some Noodle Bar, Nowhere Town");
    expect(r.route.search).toBe("Some Noodle Bar, Nowhere Town");
    expect(dest(await go("Some Noodle Bar", "City A, Vietnam"))).toBe("Some Noodle Bar, City A, Vietnam");
    expect(dest(await go("Some Noodle Bar"))).toBe("Some Noodle Bar");
  });
  it("the words are the plan's: no Guide, no 'hers'; a search says nothing of where the place sits", async () => {
    const searched = await go("Stay B Resort", "City B");
    expect(searched.result.shown).toContain("nothing in the plan gives an address or map place for this");
    expect(searched.result.say).toContain("Say nothing of where it sits or how far it is.");
    const known = await go("Stay A Hotel", "City A");
    expect(dest(known)).toBe("1 Made Up Street, City A");
    expect(known.result.shown).toContain("to the place as the plan has it");
    expect(known.route.search).toBeUndefined();
    for (const r of [searched, known, await executeTool("directions", { tripId: plan.tripId, place: "", way: "walk" }, ken)]) expect(JSON.stringify((r as any).result)).not.toMatch(/\bGuide\b|\bhers?\b/i);
  });
  // Dec 1 2026: the tool read a trip's places for anyone who named its id.
  it("someone who is not on the trip gets nothing of it, whatever place they name; a trip that is no trip, the same", async () => {
    const stranger = await prisma.traveler.create({ data: { displayName: `${NAMES.a}-stranger` } });
    try {
      for (const place of ["Stay A Hotel", "Stay B Resort", ""]) {
        const r: any = await executeTool("directions", { tripId: plan.tripId, place, town: "City A", way: "taxi" }, who("Stranger", stranger.id));
        expect(r.result, place).toEqual({ error: "That trip isn't one of yours." });
        expect(r.route, place).toBeUndefined();
      }
      const gone: any = await executeTool("directions", { tripId: "no-such-trip", place: "Stay A Hotel", way: "taxi" }, ken);
      expect(gone.result).toEqual({ error: "That trip isn't one of yours." });
      expect(gone.route).toBeUndefined();
    } finally { await prisma.traveler.delete({ where: { id: stranger.id } }); }
  });
});

// Nov 30 2026, the exam's re-asks. Asked "where are we sleeping tonight" by someone the plan has no night for, one
// answer in three still named another family's hotel; a person whose days end in Cambodia was told their days "run
// through Vietnam, Cambodia and Japan"; a free day "has no lines at all". Wander works each out and says it to Scout.
describe("H3 what the plan holds for the person asking is worked out by Wander and sent with their question", () => {
  const line = (person: string, own: { from: string | null; to: string | null }, today: string | null) => planAskerLine(plan.tripId, person, own, today);
  const ALL = { from: null, to: null };
  it("tonight's stay, when the plan has one for them", async () => {
    const t = await line(NAMES.a, ALL, "2026-12-15");
    expect(t).toBe(`Where ${NAMES.a} sleeps, worked out by Wander from WHERE EVERYONE SLEEPS: tonight (Tue, Dec 15) the plan has ${NAMES.a} at Stay A Hotel. Asked where they sleep, say this as given; a stay for other people is never part of the answer.`);
  });
  it("their own days and only the countries of those days; a night before their days has no stay, and the next one is named", async () => {
    const t = await line(NAMES.a, { from: "2026-12-25", to: "2027-01-01" }, "2026-12-24");
    expect(t).toContain(`${NAMES.a}'s own days on this trip, from the trip's list of who travels when: Fri, Dec 25 to Fri, Jan 1, in Vietnam and Cambodia. The trip's other days and countries are other people's: never say they are ${NAMES.a}'s.`);
    expect(t).not.toContain("Japan");
    expect(t).toContain(`the plan has no stay for ${NAMES.a} tonight (Thu, Dec 24); the next night it has for them is Fri, Dec 25, at Stay A Hotel.`);
  });
  it("a stay that names other people is never theirs: no stay tonight, and the hotel isn't said", async () => {
    const t = await line("Lee Other", ALL, "2026-12-27");
    expect(t).toContain("the plan has no stay for Lee Other tonight (Sun, Dec 27); the next night it has for them is Wed, Dec 30, at Stay B Resort.");
    expect(t).not.toContain("Stay D");
    expect(await line(NAMES.a, ALL, "2026-12-27")).toContain(`tonight (Sun, Dec 27) the plan has ${NAMES.a} at Stay D Hotel.`);
  });
  it("before the trip: the first night; after it: nothing about a night; days that end early leave later stays out", async () => {
    expect(await line(NAMES.a, ALL, "2026-12-10")).toContain(`the first night the plan has a stay for ${NAMES.a} is Tue, Dec 15, at Stay A Hotel.`);
    expect(await line(NAMES.a, ALL, "2027-02-01")).toBe("");
    const early = await line(NAMES.a, { from: null, to: "2026-12-20" }, "2026-12-26");
    expect(early).toContain("Mon, Dec 14 to Sun, Dec 20, in Vietnam.");
    expect(early).toContain(`${NAMES.a}'s days on this trip ended Sun, Dec 20; the plan has no stay for them tonight (Sat, Dec 26).`);
    expect(early).not.toMatch(/Stay [BD]/);
  });
  it("their last day reads as their last day, and a stay that night still shows; someone on every day has no 'other days'", async () => {
    // (Stay B's last night is Dec 31: a person whose days end Jan 1 flies home that day)
    const last = await line(NAMES.a, { from: "2026-12-25", to: "2027-01-01" }, "2027-01-01");
    expect(last).toContain(`Fri, Jan 1 is ${NAMES.a}'s last day on this trip, and the plan has no stay for them tonight.`);
    expect(last).not.toContain("the next night");
    expect(await line(NAMES.a, { from: "2026-12-14", to: "2026-12-27" }, "2026-12-27")).toContain(`tonight (Sun, Dec 27) the plan has ${NAMES.a} at Stay D Hotel`);
    const whole = await line(NAMES.a, { from: "2026-12-14", to: "2027-01-02" }, "2026-12-15");
    expect(whole).toContain("Mon, Dec 14 to Sat, Jan 2, in Vietnam, Cambodia and Japan.");
    expect(whole).not.toContain("other people's");
  });
  it("chaos: no name, a trip that isn't there, a date that isn't one, days the wrong way round", async () => {
    expect(await line("", ALL, "2026-12-15")).toBe("");
    expect(await planAskerLine("no-such-trip", NAMES.a, ALL, "2026-12-15")).toBe("");
    expect(await line(NAMES.a, ALL, "tonight")).toContain("the first night the plan has a stay for");
    expect(await line(NAMES.a, ALL, null)).toContain("the first night the plan has a stay for");
    // (days the wrong way round are read as no days of their own: the stay for everyone is still theirs)
    const backwards = await line(NAMES.a, { from: "2027-01-01", to: "2026-12-25" }, "2026-12-25");
    expect(backwards).not.toContain("own days");
    expect(backwards).not.toContain("no stay");
    expect(backwards).toContain(`tonight (Fri, Dec 25) the plan has ${NAMES.a} at Stay A Hotel.`);
  });
  it("a stay is a person's by their whole first name: a name inside another's gets nothing of theirs", async () => {
    // (Stay D Hotel, the night of Dec 27, is "Pat"'s on one row and "Sam"'s on the other)
    for (const other of ["Pa Short", "Sammy Long", "Am Inside"]) {
      const said = await line(other, ALL, "2026-12-27");
      expect(said).toContain(`the plan has no stay for ${other} tonight (Sun, Dec 27)`);
      expect(said).not.toMatch(/tonight \(Sun, Dec 27\) the plan has .* at Stay D Hotel/);
    }
    expect(await line("Sam Whole", ALL, "2026-12-27")).toContain("tonight (Sun, Dec 27) the plan has Sam Whole at Stay D Hotel.");
    expect(await line("SAM", ALL, "2026-12-27")).toContain("tonight (Sun, Dec 27) the plan has SAM at Stay D Hotel.");
  });
  it("it goes to Scout with RIGHT NOW on a plan trip, after the time", async () => {
    sentToModel.length = 0;
    await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "where do we sleep tonight", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: "2026-12-15T15:00:00Z", localDate: "2026-12-15", localTime: "10:00 PM", weekday: "Tuesday", timeZone: "Asia/Ho_Chi_Minh" },
    });
    const sent = JSON.stringify(sentToModel[0].messages);
    expect(sent).toContain(`tonight (Tue, Dec 15) the plan has ${NAMES.a} at Stay A Hotel`);
    expect(sent.indexOf("RIGHT NOW for")).toBeLessThan(sent.indexOf("worked out by Wander from WHERE EVERYONE SLEEPS"));
    expect(sentToModel[0].system[0].text).not.toContain("worked out by Wander from WHERE EVERYONE SLEEPS");
  });
  it("a day with nothing in the plan says so in a person's words, and a day with something doesn't", () => {
    expect(dayBlock("2026-12-17")).toContain("\n  - (nothing is in the plan for this day yet)");
    expect(dayBlock("2026-12-15")).not.toContain("nothing is in the plan for this day yet");
    expect(dayBlock("2026-12-20")).not.toContain("nothing is in the plan for this day yet");
  });
});

describe("F2 the people line says the plan has more people than Wander", () => {
  it("word for word while the plan has no list of people, and not the old sentence", () => {
    expect(stable).toContain(`${NAMES.a}, ${NAMES.b}. The plan is for more people than have joined Wander, and Wander does not hold the full list yet. "For" says who a thing in the plan applies to; "For Everyone" means everyone traveling that day. Asked who is on the trip, name who has joined Wander and say the plan's full list is not in Wander yet.`);
    expect(stable).not.toContain("may be smaller");
  });
  // (Dec 2 2026: with the plan's ten people in Wander, this text still told Scout the list was not there)
  it("once the plan's list of people is in Wander, it says so and where the list is; with the list gone, the first sentence is back", async () => {
    const people: [string, number][] = [[NAMES.a, 1], [NAMES.b, 1], ["Sam", 2], ["Lee", 3]];
    try {
      for (const [i, [name, family]] of people.entries())
        await prisma.tripPerson.create({ data: { tripId: plan.tripId, name, family, familyLabel: `Family ${family}`, abroadFrom: "2026-12-14", abroadTo: "2027-01-02", sortOrder: i } });
      const withList = (await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW })).stable;
      expect(withList).toContain(`${NAMES.a}, ${NAMES.b}. The plan's own list of who is on this trip, by family, is in Wander: money_so_far gives it (its "families"). It can be longer than who has joined Wander. "For" says who a thing in the plan applies to; "For Everyone" means everyone traveling that day. Asked who is on the trip, answer from the plan's list by family; who has joined Wander is said only when they ask that.`);
      expect(withList).not.toMatch(/does not hold the full list|full list is not in Wander|may be smaller/);
      // (nothing else in the trip's text moves)
      const cut = (s: string) => s.replace(/^PEOPLE ON THIS TRIP IN WANDER.*$/m, "");
      expect(cut(withList)).toBe(cut(stable));
    } finally {
      await prisma.tripPerson.deleteMany({ where: { tripId: plan.tripId } });
    }
    expect((await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW })).stable).toBe(stable);
  });
  // (Dec 2 2026, Ken: "Please keep instinct out of the way, but do not hide its existence". Batch 162, Dec 9 2026, the
  // learning walk's plan, item 5: it "is shown to Ken and Larisa only", so Scout is told of it only when the asker plans
  // the trip, in the part written for the asker. Until then one sentence in the part kept for everyone named it.)
  it("a reviewer account is not in the list of people; the part kept for everyone never names it; the asker's part says what it is only when the asker plans the trip", async () => {
    const SENTENCE = `The People screen also lists Rvscout, last, as "Ken's AI reviewer": an account that checks Wander for Ken, not a traveler. Only the people who plan this trip are shown it. Never name it among the people on the trip. Asked who or what Rvscout is, say that plainly.`;
    const bot = await prisma.traveler.create({ data: { displayName: "Rvscout" } });
    try {
      await prisma.tripMember.create({ data: { tripId: plan.tripId, travelerId: bot.id, role: "reviewer" } });
      const forPlanner = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW, askerPlans: true });
      const forOther = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW });
      // (the part kept for everyone: not a byte moves, whoever asks)
      expect(forPlanner.stable).toBe(stable);
      expect(forOther.stable).toBe(stable);
      expect(stable.match(/^PEOPLE ON THIS TRIP IN WANDER.*$/m)![0]).toContain(`: ${NAMES.a}, ${NAMES.b}. The plan is for more people`);
      // (someone who doesn't plan the trip: Scout is told nothing of it)
      expect(forOther.live).toBe(live);
      expect(forOther.stable + forOther.live).not.toContain("Rvscout");
      // (someone who plans it: the one sentence, once, and nothing else moves)
      expect(forPlanner.live).toContain(SENTENCE);
      expect((forPlanner.stable + forPlanner.live).match(/Rvscout/g)).toHaveLength(2);
      expect(forPlanner.live.split("\n").filter((l) => !l.includes("Rvscout")).join("\n")).toBe(live);
    } finally {
      await prisma.tripMember.deleteMany({ where: { travelerId: bot.id } });
      await prisma.traveler.delete({ where: { id: bot.id } });
    }
    // (no such account on the trip: a planner's asking adds nothing)
    const after = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW, askerPlans: true });
    expect(after.stable).toBe(stable);
    expect(after.live).toBe(live);
  });
  // (Dec 1 2026: Scout told a traveler "no line brings you back to the hotel"; the word came from Wander's own headings)
  it("the plan trip's text never calls a thing in the plan a 'line'", () => {
    expect(stable.match(/^.*\blines?\b.*$/gim) || []).toEqual([]);
  });
});

describe("F3 a day spent getting there is headed 'on the way to'", () => {
  it("Dec 14 (a take-off on California's clock, no stay the night before) and Dec 15 (a take-off on Korea's, no stay the night before)", () => {
    expect(stable).toMatch(/^Monday, December 14 \(2026-12-14\) — on the way to City A, Vietnam \(Vietnam time\)$/m);
    expect(stable).toMatch(/^Tuesday, December 15 \(2026-12-15\) — on the way to City A, Vietnam \(Vietnam time\)$/m);
  });
  it("Jan 1 (a stay the night before) and Jan 2 (only a landing) are headed as before", () => {
    expect(stable).toMatch(/^Friday, January 1 \(2027-01-01\) — City B, Cambodia \(Cambodia time\), with Backroads$/m);
    expect(stable).toMatch(/^Saturday, January 2 \(2027-01-02\) — City C, Japan \(Japan time\)$/m);
    expect(stable).not.toMatch(/on the way to City (B|C)/);
  });
  it("no other day of the trip says it", () => {
    expect(stable.match(/on the way to/g)?.length).toBe(2);
  });
});

describe("F6 a plan trip is sent three tool descriptions that no longer say Japan", () => {
  const OLD = [
    "Japan time, YYYY-MM-DDTHH:MM, when its moment has passed (a bus leaving at 8:15 tomorrow → that time). Only for a message about a moment; otherwise leave out (it shows for 3 days).",
    "JPY (yen) unless they said dollars",
    "Japan dates, YYYY-MM-DD (today if none). Up to 16.",
  ];
  const NEW = [
    "That day's own clock, YYYY-MM-DDTHH:MM, when its moment has passed (a bus leaving at 8:15 tomorrow → that time). Only for a message about a moment; otherwise leave out (it shows for 3 days).",
    "Only the currency they said: JPY (yen) or USD (dollars). Leave out when they said none.",
    "The trip's dates, YYYY-MM-DD (today if none). Up to 16.",
  ];
  it("the request's tools hold the three new descriptions and none of the three old", async () => {
    sentToModel.length = 0;
    const r = await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "Hello", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: NOW.toISOString(), localDate: "2026-12-20", localTime: "9:00 AM", weekday: "Sunday", timeZone: PHONE },
    });
    expect(r.status).toBe(200);
    const sentTools = JSON.stringify(sentToModel[0].tools);
    for (const w of NEW) expect(sentTools).toContain(JSON.stringify(w).slice(1, -1));
    for (const w of OLD) expect(sentTools).not.toContain(JSON.stringify(w).slice(1, -1));
  });
  it("the shared list is never changed by it", () => {
    const shared = JSON.stringify(scoutTools);
    for (const w of OLD) expect(shared).toContain(JSON.stringify(w).slice(1, -1));
    for (const w of NEW) expect(shared).not.toContain(JSON.stringify(w).slice(1, -1));
  });
});

describe("F7 a currency Wander can't keep is never kept as yen", () => {
  const rows = () => prisma.tripExpense.count({ where: { tripId: plan.tripId } });
  const NO_KEEP = "Wander keeps yen and US dollars only so far, so nothing was kept.";
  it("plan trip, Vietnam day, VND: nothing is written", async () => {
    const before = await rows();
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 600000, currency: "VND", what: "Dinner", date: "2026-12-20" }, ken)).result;
    expect(r).toEqual({ kept: false, question: NO_KEEP });
    expect(await rows()).toBe(before);
  });
  it("plan trip, Vietnam day, JPY said: kept as yen", async () => {
    const before = await rows();
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 1500, currency: "JPY", what: "Yen on a Vietnam day", date: "2026-12-20" }, ken)).result;
    expect(r.kept).toBe(true);
    expect((await prisma.tripExpense.findFirst({ where: { tripId: plan.tripId, what: "Yen on a Vietnam day" } }))?.currency).toBe("JPY");
    expect(await rows()).toBe(before + 1);
  });
  it("every spelling of yen and dollars is still kept; every other currency is refused (EUR, dong, riel, an empty word is 'none said')", async () => {
    const before = await rows();
    for (const c of ["yen", "¥", "円", "usd", "$", "dollar", "Dollars"]) {
      expect(((await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 5, currency: c, what: `spelled ${c}`, date: "2027-01-02" }, ken)).result as any).kept, c).toBe(true);
    }
    expect(await rows()).toBe(before + 7);
    for (const c of ["EUR", "dong", "riel", "THB", "VND "]) {
      expect(((await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 5, currency: c, what: "nope", date: "2027-01-02" }, ken)).result as any).kept, c).toBe(false);
    }
    expect(await rows()).toBe(before + 7);
  });
  it("change_expense with VND: the row is as it was", async () => {
    const kept: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 40, currency: "USD", what: "Change me", date: "2027-01-02" }, ken)).result;
    expect(kept.kept).toBe(true);
    const was = await prisma.tripExpense.findUnique({ where: { id: kept.id } });
    const r: any = (await executeTool("change_expense", { tripId: plan.tripId, id: kept.id, amount: 600000, currency: "VND" }, ken)).result;
    expect(r).toEqual({ changed: false, question: "Wander keeps yen and US dollars only so far, so nothing was changed." });
    expect(await prisma.tripExpense.findUnique({ where: { id: kept.id } })).toEqual(was);
  });
});

describe("F8 Scout's notes and notices are on the day's clock on a plan trip", () => {
  const made: { notes: string[]; alerts: string[] } = { notes: [], alerts: [] };
  afterAll(async () => {
    await prisma.tripNote.deleteMany({ where: { id: { in: made.notes } } });
    await prisma.tripAlert.deleteMany({ where: { id: { in: made.alerts } } });
  });
  it("a note and a notice made at 11:30 PM Dec 20 in Vietnam, asked ten minutes later: still Dec 20", async () => {
    const created = new Date("2026-12-20T16:30:00Z");
    const mk = (source: string, text: string, n: number) => prisma.tripNote.create({ data: { tripId: plan.tripId, travelerId: plan.travelers.pat, authorName: NAMES.a, clientId: `f8-${n}`, original: text, text, source, createdAt: created } });
    made.notes.push((await mk("typed", "Bring the tea to Place C", 1)).id, (await mk("scout-answer", "The list Scout made", 2)).id);
    made.alerts.push((await prisma.tripAlert.create({ data: { tripId: plan.tripId, fromId: plan.travelers.sam, fromName: NAMES.b, text: "The bus leaves at nine", createdAt: created } })).id);
    clockAt("2026-12-20T16:40:00Z");
    sentToModel.length = 0;
    const r = await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "What did I keep?", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: "2026-12-20T16:40:00Z", localDate: "2026-12-20", localTime: "8:40 AM", weekday: "Sunday", timeZone: PHONE },
    });
    expect(r.status).toBe(200);
    const sent = JSON.stringify(sentToModel[0].messages);
    expect(sent).toContain("kept today");
    expect(sent).toContain("kept Dec 20, 11:30 PM Vietnam time");
    expect(sent).toContain("From Sam Hashplan, Sun, Dec 20: ");        // (a notice's day, in the form Scout is always given one)
    expect(sent).toContain("The bus leaves at nine");
    // (the phone's own calendar line says "tomorrow is Monday, Dec 21", which is true; nothing KEPT or TOLD says it)
    expect(sent).not.toContain("December 21");
    expect(sent).not.toMatch(/kept [^"]*Dec 21|kept Monday|Mon, Dec 21: /);
  });
});

describe("F9 a plan trip's tool results never say the Guide, a sheet, a tab or a cell", () => {
  const WORDS = [/\bGuide\b/i, /\bsheet\b/i, /spreadsheet/i, /her tab/i, /\btabs?\b/i, /\bcell\b/i, /rail sheet/i, /\bxlsx\b/i];
  it("every read tool", async () => {
    clockAt("2026-12-20T16:00:00Z");
    const t = plan.tripId;
    const dayId = (await prisma.day.findFirst({ where: { tripId: t, date: new Date("2026-12-20T00:00:00Z") } }))!.id;
    const calls: [string, any][] = [
      ["get_trip_summary", { tripId: t }], ["get_all_days", { tripId: t }], ["get_day_details", { dayId }], ["get_city_experiences", { tripId: t, cityId: plan.cities.get("city-a")! }],
      ["get_weather", { tripId: t, dates: ["2026-12-20"] }], ["packing_tips", { tripId: t }], ["money_so_far", { tripId: t }],
      ["my_alerts", { tripId: t }], ["get_my_notes", { tripId: t }], ["get_todos", { tripId: t }], ["get_same_day_plans", { tripId: t, date: "2026-12-20" }],
      ["check_travel_readiness", { tripId: t }], ["get_open_decisions", { tripId: t }], ["get_group_interests", { tripId: t }], ["list_hidden_cities", { tripId: t }],
    ];
    const hits: string[] = [];
    for (const [tool, input] of calls) {
      // (a web address is a link's own text, not a sentence of Wander's: packing_tips' source link has "guide" in its path)
      const text = JSON.stringify((await executeTool(tool, input, ken)).result).replace(/https?:\/\/[^"\s\\]+/g, "(link)");
      for (const w of WORDS) { const m = text.match(new RegExp(`.{0,60}${w.source}.{0,40}`, "i")); if (w.test(text)) hits.push(`${tool} ${w}: …${m?.[0]}…`); }
    }
    expect(hits).toEqual([]);
  });
});

describe("F10 get_same_day_plans on a plan trip says where the plan's own lines are when Wander has none added (234d)", () => {
  it("an empty list comes with the note; the note names no Guide, sheet or tab", async () => {
    const r: any = (await executeTool("get_same_day_plans", { tripId: plan.tripId, date: "2026-12-22" }, ken)).result;
    expect(r.choices).toEqual([]);
    expect(r.note).toBe("Nothing has been added in Wander. This list holds only what people add in Wander; everything in the plan itself is in DAY BY DAY.");
  });
});

describe("F11 on a plan trip with no currency said: ask unless the day is known to be in Japan", () => {
  const ASK = "Which currency? Wander keeps yen and US dollars only so far.";
  const rows = () => prisma.tripExpense.count({ where: { tripId: plan.tripId } });
  it("a date outside the trip's days (2026-11-17): kept false, nothing written", async () => {
    const before = await rows();
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 20000, what: "A deposit", date: "2026-11-17" }, ken)).result;
    expect(r.kept).toBe(false);
    expect(JSON.stringify(r)).toContain(ASK);
    expect(await rows()).toBe(before);
  });
  it("no date, at a clock before the trip starts: the same", async () => {
    clockAt("2026-11-17T18:00:00Z");
    const before = await rows();
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 20000, what: "Before we leave" }, ken)).result;
    expect(r.kept).toBe(false);
    expect(JSON.stringify(r)).toContain(ASK);
    expect(await rows()).toBe(before);
  });
  it("a Japan day: kept as yen, as before", async () => {
    const before = await rows();
    const r: any = (await executeTool("add_expense", { tripId: plan.tripId, paidBy: "Pat", amount: 900, what: "Tea in Japan", date: "2027-01-02" }, ken)).result;
    expect(r.kept).toBe(true);
    expect((await prisma.tripExpense.findFirst({ where: { tripId: plan.tripId, what: "Tea in Japan" } }))?.currency).toBe("JPY");
    expect(await rows()).toBe(before + 1);
  });
});

// ---- S2b-fix2 (Nov 17 2026) ----
const say = (t: string) => ({ type: "text", text: t, citations: null });
const callTool = (name: string, input: any) => ({ stop_reason: "tool_use", content: [{ type: "tool_use", id: `tu-${name}`, name, input }] });
const endWith = (t: string) => ({ stop_reason: "end_turn", content: [say(t)] });
const askChat = (message: string, extra: any = {}) => request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
  message, context: { page: "Home", tripId: plan.tripId }, history: [], ...extra,
  clientTime: { iso: "2026-12-20T16:40:00Z", localDate: "2026-12-20", localTime: "8:40 AM", weekday: "Sunday", timeZone: PHONE },
});
const JPEG = "/9j/4AAQSkZJRgABAQEASABIAAD/";

describe("G1 get_my_notes says when a note was kept on the day's clock", () => {
  const ids: string[] = [];
  afterAll(async () => { await prisma.tripNote.deleteMany({ where: { id: { in: ids } } }); });
  it("a note made at 11:30 PM Dec 20 in Vietnam: 'Dec 20', '11:30 PM', 'Vietnam time'; never 'Dec 21' or 'Japan time'", async () => {
    ids.push((await prisma.tripNote.create({ data: { tripId: plan.tripId, travelerId: plan.travelers.pat, authorName: NAMES.a, clientId: "g1-1", original: "Tea for Place C", text: "Tea for Place C", source: "typed", createdAt: new Date("2026-12-20T16:30:00Z") } })).id);
    clockAt("2026-12-20T16:40:00Z");
    const r: any = (await executeTool("get_my_notes", { tripId: plan.tripId }, ken)).result;
    const text = JSON.stringify(r);
    expect(r.notes[0].kept).toBe("Sun, Dec 20, 11:30 PM Vietnam time");
    expect(r.order).toBe("newest first — 'kept' says when, with its clock");
    expect(text).not.toContain("Dec 21");
    expect(text).not.toContain("Japan time");
  });
});

describe("G2 change_my_note's 'add' stamps the time on the day's clock", () => {
  const ids: string[] = [];
  afterAll(async () => { await prisma.tripNote.deleteMany({ where: { id: { in: ids } } }); });
  const mk = async (n: number, at: string) => { const row = await prisma.tripNote.create({ data: { tripId: plan.tripId, travelerId: plan.travelers.pat, authorName: NAMES.a, clientId: `g2-${n}`, original: "First words", text: "First words", source: "typed", createdAt: new Date(at) } }); ids.push(row.id); return row.id; };
  it("a note made earlier the same day on Vietnam's clock: '11:40 PM — ', no weekday", async () => {
    const id = await mk(1, "2026-12-20T15:00:00Z");
    clockAt("2026-12-20T16:40:00Z");
    expect(((await executeTool("change_my_note", { tripId: plan.tripId, noteId: id, add: "Bought the tea" }, ken)).result as any).changed).toBe(true);
    expect((await prisma.tripNote.findUnique({ where: { id } }))!.text).toMatch(/\n\n11:40 PM — Bought the tea$/);
  });
  it("a note made the day before: 'Sun, Dec 20, 11:40 PM — '", async () => {
    const id = await mk(2, "2026-12-19T15:00:00Z");
    clockAt("2026-12-20T16:40:00Z");
    await executeTool("change_my_note", { tripId: plan.tripId, noteId: id, add: "Bought the tea" }, ken);
    expect((await prisma.tripNote.findUnique({ where: { id } }))!.text).toMatch(/\n\nSun, Dec 20, 11:40 PM — Bought the tea$/);
  });
});

describe("G3 and G4 a paper and a photo kept with no day go under today on the day's clock", () => {
  afterAll(async () => {
    await prisma.tripPaper.deleteMany({ where: { tripId: plan.tripId, title: "G3 ticket" } });
    await prisma.tripPhoto.deleteMany({ where: { tripId: plan.tripId } });
  });
  it("keep_paper at 11:40 PM Dec 20 in Vietnam, no date: the row's day is 2026-12-20", async () => {
    clockAt("2026-12-20T16:40:00Z");
    script.push(callTool("keep_paper", { title: "G3 ticket", summary: "A ticket" }), endWith("Kept it under Dec 20."));
    const r = await askChat("Keep this paper", { attachments: [{ mediaType: "image/jpeg", name: "ticket.jpg", data: JPEG }] });
    expect(r.status).toBe(200);
    const row = await prisma.tripPaper.findFirst({ where: { tripId: plan.tripId, title: "G3 ticket" } });
    expect(row?.dayDate).toBe("2026-12-20");
  });
  it("keep_photo at 11:40 PM Dec 20 in Vietnam, no date: the row's day is 2026-12-20", async () => {
    clockAt("2026-12-20T16:40:00Z");
    script.push(callTool("keep_photo", { caption: "G4 view" }), endWith("Kept it under Dec 20."));
    const r = await askChat("Keep this photo", { attachments: [{ mediaType: "image/jpeg", name: "view.jpg", data: JPEG }] });
    expect(r.status).toBe(200);
    const row = await prisma.tripPhoto.findFirst({ where: { tripId: plan.tripId }, orderBy: { createdAt: "desc" } });   // (a caption is kept only in the person's own words, so none)
    expect(row?.dayDate).toBe("2026-12-20");
  });
});

describe("G5 a step that stops for a tool and calls none never sends an empty message", () => {
  const emptyUser = () => sentToModel.some((p) => (p.messages || []).some((m: any) => m.role === "user" && Array.isArray(m.content) && m.content.length === 0));
  afterEach(() => { script.length = 0; });
  it("(a) a tool_use stop with no content, then a plain answer: that answer, 200, no empty user message", async () => {
    sentToModel.length = 0;
    script.push({ stop_reason: "tool_use", content: [] }, endWith("The plan has Stay A for that night."));
    const r = await askChat("Where do we sleep tonight?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("The plan has Stay A for that night.");
    expect(sentToModel.length).toBe(2);
    expect(emptyUser()).toBe(false);
  });
  it("(b) a tool_use stop with a few words and no tool ('Checking...'): not an answer, so asked again once; the answer is the second step's alone", async () => {
    sentToModel.length = 0;
    script.push({ stop_reason: "tool_use", content: [say("Checking...")] }, endWith("The plan has Stay A for that night."));
    const r = await askChat("Where do we sleep tonight?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toBe("The plan has Stay A for that night.");
    expect(sentToModel.length).toBe(2);
    expect(emptyUser()).toBe(false);
  });
  it("(c) two such steps in a row: no third model call, and the phone gets the failure it has words and a Try again for, never an empty answer", async () => {
    sentToModel.length = 0;
    script.push({ stop_reason: "tool_use", content: [] }, { stop_reason: "tool_use", content: [] }, endWith("never reached"));
    const r = await askChat("Where do we sleep tonight?");
    expect(r.status).toBe(500);
    expect(r.body.error).toBe("Chat failed");
    expect(sentToModel.length).toBe(2);
    expect(emptyUser()).toBe(false);
  });
  it("(d) a tool_use stop with a whole answer written and no tool: the answer stands, one model call", async () => {
    sentToModel.length = 0;
    script.push({ stop_reason: "tool_use", content: [say("The plan has Stay A for that night, with check-in from 3:00 PM.")] }, endWith("never reached"));
    const r = await askChat("Where do we sleep tonight?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toBe("The plan has Stay A for that night, with check-in from 3:00 PM.");
    expect(sentToModel.length).toBe(1);
    expect(emptyUser()).toBe(false);
  });
});

describe("G6 a weekday Scout says is checked against the calendar", () => {
  afterEach(() => { script.length = 0; });
  it("a first answer with 'Monday, Dec 22', a second with 'Tuesday, Dec 22': the second is the reply, two model calls, and the second call was told", async () => {
    sentToModel.length = 0;
    script.push(endWith("You sleep at Stay A the night of Monday, Dec 22."), endWith("You sleep at Stay A the night of Tuesday, Dec 22."));
    const r = await askChat("Where are we sleeping on the 22nd?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("Tuesday, Dec 22");
    expect(r.body.reply).not.toContain("Monday");
    expect(sentToModel.length).toBe(2);
    const told = JSON.stringify(sentToModel[1].messages.at(-1));
    expect(told).toContain(`(Wander) Your answer says \\"Monday, Dec 22\\", but on this trip's calendar that date is a Tuesday. Read the date again in DAY BY DAY or WHERE EVERYONE SLEEPS: the weekday written beside a date there is right. Then write your whole answer again, as your reply to the question — don't mention this check.`);
  });
  it("both answers wrong: the reply reads 'Dec 22' with no weekday", async () => {
    sentToModel.length = 0;
    script.push(endWith("You sleep at Stay A the night of Monday, Dec 22."), endWith("It is Stay A on Monday, Dec 22."));
    const r = await askChat("Where are we sleeping on the 22nd?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("It is Stay A on Dec 22.");
    expect(r.body.reply).not.toMatch(/Monday/);
    expect(sentToModel.length).toBe(2);
  });
  it("two wrong in one answer: one note naming both, each with the weekday it is", async () => {
    sentToModel.length = 0;
    script.push(endWith("Monday, Dec 22 and then Wed, Dec 24."), endWith("Tuesday, Dec 22 and then Thu, Dec 24."));
    await askChat("Walk me through it");
    expect(JSON.stringify(sentToModel[1].messages.at(-1))).toContain(`\\"Monday, Dec 22\\" (that date is a Tuesday) and \\"Wed, Dec 24\\" (that date is a Thursday). Read each date again in DAY BY DAY or WHERE EVERYONE SLEEPS`);
  });
  it("a right first answer: one model call, the reply unchanged", async () => {
    sentToModel.length = 0;
    script.push(endWith("You sleep at Stay A the night of Tuesday, Dec 22."));
    const r = await askChat("Where are we sleeping on the 22nd?");
    expect(r.body.reply).toBe("You sleep at Stay A the night of Tuesday, Dec 22.");
    expect(sentToModel.length).toBe(1);
  });
});

describe("B209 when to leave for the airport on a flight within Vietnam (Batch 209, Dec 17 2026)", () => {
  const VN = "Asia/Ho_Chi_Minh";
  const mk = (n: number, o: { date: string; kind: string; title: string; time: string; forWhom: string; detail?: string }) => prisma.guideItem.create({ data: {
    tripId: plan.tripId, snapshotId: plan.snapshotId, sortOrder: 900 + n, source: "Larisa's notes", sourceRef: `plan:b209-${n}`, timeZone: VN, ...o, date: new Date(`${o.date}T00:00:00Z`) } as any });
  const text = async () => { const p = await buildGuideContextParts(plan.tripId, { phoneZone: PHONE, now: NOW }); return `${p.stable}\n${p.live}`; };
  it("is Wander's estimate from the flight's own town with 2 hours at the airport, and the plan's own ride replaces it", async () => {
    const before = await text();
    const ids: string[] = [];
    try {
      ids.push((await mk(1, { date: "2026-12-18", kind: "flight", title: "QQ 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", time: "10:30", forWhom: "Pat & Sam", detail: "Lands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time" })).id);
      ids.push((await mk(2, { date: "2026-12-20", kind: "flight", title: "QQ 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", time: "19:00", forWhom: "Pat & Sam", detail: "Lands at Hanoi Noi Bai (HAN), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time" })).id);
      const both = await text();
      // the day's city is where the day ENDS, so the town comes from the flight's line; a flight within Vietnam: 2 hours
      expect(both).toContain("leave Hanoi for Noi Bai by about 7:45 AM (about 45 min to the airport + 2 hr there for a flight within Vietnam). This is WANDER'S OWN ESTIMATE");
      expect(both).toContain("leave Ho Chi Minh City for Tan Son Nhat by about 4:15 PM (about 45 min to the airport + 2 hr there for a flight within Vietnam)");
      expect(both.split("LEAVING FOR THE AIRPORT")[1]).not.toMatch(/QQ 2\d\d[^\n]*international/);
      // the plan's own car for the same people: its time is the answer, never the estimate beside it
      const ride = await mk(3, { date: "2026-12-20", kind: "travel", title: "Car to airport", time: "16:00", forWhom: "Pat & Sam" });
      ids.push(ride.id);
      const withRide = await text();
      expect(withRide).not.toContain("by about 4:15 PM");
      expect(withRide.split("LEAVING FOR THE AIRPORT")[1]).toContain("the plan has its own way of getting to the airport");
      expect(withRide).toContain("leave Hanoi for Noi Bai by about 7:45 AM");
      // a ride that is another family's leaves this flight's estimate alone
      await prisma.guideItem.update({ where: { id: ride.id }, data: { forWhom: "Somebody Else" } });
      expect(await text()).toContain("by about 4:15 PM");
    } finally {
      await prisma.guideItem.deleteMany({ where: { id: { in: ids } } });
    }
    expect(await text()).toBe(before);
  });
});

// Batch 234f (Dec 20 2026), after the six-call check: a person asking at 1 PM what is near the hotel read her own name
// in a list beside "you", her husband and daughter as "your family and" them (another family, as she read it), this
// morning's walk offered as worth saving, and her stay "tentative, not confirmed yet". Nothing said in one place who
// the asker's family is: the trip's text sends Scout to money_so_far for the plan's list by family.
describe("F11 the asker's family by name in RIGHT NOW (234f)", () => {
  const ALL = { from: null, to: null };
  const people: [string, number][] = [[NAMES.a, 1], [NAMES.b, 1], ["Uma", 2], ["Tess", 2], ["Lee", 3]];
  beforeAll(async () => {
    for (const [i, [name, family]] of people.entries())
      await prisma.tripPerson.create({ data: { tripId: plan.tripId, name, family, familyLabel: `Family ${family}`, abroadFrom: "2026-12-14", abroadTo: "2027-01-02", sortOrder: i } });
  });
  afterAll(async () => { await prisma.tripPerson.deleteMany({ where: { tripId: plan.tripId } }); });
  it("names the asker's family from the plan's list, the asker first and as \"you\"", async () => {
    expect(await planAskerLine(plan.tripId, NAMES.a, ALL, "2026-12-15")).toContain(`${NAMES.a}'s family, from the plan's list by family: ${NAMES.a} and ${NAMES.b}. Speaking to ${NAMES.a}, they are "your family" and ${NAMES.a} is "you".`);
    expect(await planAskerLine(plan.tripId, "Tess", ALL, "2026-12-15")).toContain(`Tess's family, from the plan's list by family: Tess and Uma. Speaking to Tess, they are "your family" and Tess is "you".`);
    expect(await planAskerLine(plan.tripId, "Lee", ALL, "2026-12-15")).toContain("Lee has no one else in their family on the plan's list by family.");
    // (another family's people are never in it)
    expect(await planAskerLine(plan.tripId, "Uma", ALL, "2026-12-15")).not.toMatch(new RegExp(`list by family: [^.]*(${NAMES.a}|${NAMES.b}|Lee)`));
  });
  it("by a whole first name; nobody on the list, or someone following from home, gets no family line", async () => {
    expect(await planAskerLine(plan.tripId, "Tessa Long", ALL, "2026-12-15")).not.toContain("list by family");
    expect(await planAskerLine(plan.tripId, "Nobody Here", ALL, "2026-12-15")).not.toContain("list by family");
    expect(await planAskerLine(plan.tripId, NAMES.a, ALL, "2026-12-15", false)).not.toContain("list by family");
    expect(await planAskerLine(plan.tripId, "Tess Whole", ALL, "2026-12-15")).toContain(`Tess Whole's family, from the plan's list by family: Tess Whole and Uma.`);
  });
  it("one of the family whose own days don't cover the asker's has them said, and \"your family\" on a day is who is there", async () => {
    await prisma.tripPerson.updateMany({ where: { tripId: plan.tripId, name: "Tess" }, data: { abroadFrom: "2026-12-23" } });
    try {
      expect(await planAskerLine(plan.tripId, "Uma", ALL, "2026-12-15")).toContain(`Uma's family, from the plan's list by family: Uma and Tess (Tess's own days: Wed, Dec 23 to Sat, Jan 2). Speaking to Uma, they are "your family" (on a day, those of them whose days include it) and Uma is "you".`);
      // (days that cover the asker's need no word)
      expect(await planAskerLine(plan.tripId, "Tess", ALL, "2026-12-23")).toContain(`Tess's family, from the plan's list by family: Tess and Uma. Speaking to Tess, they are "your family" and Tess is "you".`);
    } finally {
      await prisma.tripPerson.updateMany({ where: { tripId: plan.tripId, name: "Tess" }, data: { abroadFrom: "2026-12-14" } });
    }
  });
  it("it goes to Scout with RIGHT NOW, never in the part kept for everyone", async () => {
    sentToModel.length = 0;
    await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
      message: "whats near the hotel", context: { page: "Home", tripId: plan.tripId }, history: [],
      clientTime: { iso: "2026-12-15T06:00:00Z", localDate: "2026-12-15", localTime: "1:00 PM", weekday: "Tuesday", timeZone: "Asia/Ho_Chi_Minh" },
    });
    const sent = JSON.stringify(sentToModel[0].messages);
    expect(sent).toContain(`${NAMES.a}'s family, from the plan's list by family: ${NAMES.a} and ${NAMES.b}.`);
    expect(sent.indexOf("RIGHT NOW for")).toBeLessThan(sent.indexOf("list by family:"));
    expect(sentToModel[0].system[0].text).not.toContain("from the plan's list by family:");
  });
  it("the plan trip's prompt says who \"your family\" holds, what is over today, and a tentative stay with no \"yet\"", () => {
    expect(PLAN_BLOCK).toContain("RIGHT NOW names the asker's family.");
    expect(PLAN_BLOCK).toContain("is said as past (\"this morning's plan had…\") or left out");
    expect(PLAN_BLOCK).toContain("never with \"yet\",\n  \"still\"");
    expect(PLAN_BLOCK).not.toMatch(/not confirmed yet|still tentative/);
  });
});

// Batch 234g (Dec 20 2026), after the seven-call check of 234f: all seven answers joined their sentences with dashes,
// up to four in one answer. Nothing in the plan trip's text said how a sentence is joined.
describe("F12 no dash inside a sentence (234g)", () => {
  it("the plan trip's prompt says it once, with a date range and a hyphen inside a word", () => {
    const one = PLAN_BLOCK.replace(/\n  /g, " ");
    expect(one).toContain("In every answer, no dash inside a sentence (an em dash, an en dash or a hyphen with spaces round it) joins two thoughts or sets off an aside: a full stop, a comma or brackets do that work, a date range is \"Mon, Dec 21 to Fri, Dec 25\", and a hyphen inside a word stays.");
    expect(one.split("no dash inside a sentence").length).toBe(2);
  });
});

describe("F13 near the hotel, a place found online gets no street (234h; the fallback since 234i)", () => {
  it("its name and what it is; never a street, an address, an alley, on, off or at the end of; one named place by its own page", () => {
    const one = PLAN_BLOCK.replace(/\n  /g, " ");
    expect(one).toContain('A place found online is given by its name and what it is, never its street, its address, an alley, or that it is "on", "off" or "at the end of" a named street: one page can give one place another\'s street, and Maps finds a place by its name.');
    // (234i: the hotel's own street is no longer said; how far comes from Google's place search, or a page in the fallback)
    expect(one).not.toContain("The hotel's own street, from the plan, may be said");
    expect(one).toContain('Asked where one named place is ("where is the egg coffee place?"): web_search that place by its name and give the address as its own page or a map listing gives it, said as found online.');
    expect(one).not.toContain("for that place by name");
    expect(one).not.toContain("which alley it is in");
  });
});

// Batch 234i (Dec 20 2026), after the paid check of 234h (measure not met): a chocolate shop "on your own street" that is
// on another street, from a web snippet. Near the hotel, Scout names only places Google's place search returned around
// the hotel's own point (services/planHotelNear.ts; the tool itself in scout-plan-hotel-near.test.ts).
describe("F14 near the hotel, places from Google around the hotel (234i)", () => {
  const one = PLAN_BLOCK.replace(/\n  /g, " ");
  it("the bullet: the tool once with the one kind that fits best, a second call only for two kinds, two or three places in the whole answer (234j), its words, from Google; no street, the hotel's included", () => {
    expect(one).toContain('Call places_near_hotel once, with the one kind that fits the question best ("things to see" when they ask what is near; "coffee" when they ask for coffee), and with hotel only when they named one that isn\'t tonight\'s.');
    expect(one).toContain("A second call only when they asked for two kinds of place.");
    expect(one).toContain("Name two or three places in the whole answer, in running sentences: never a list, dashes or bullets. Each one with how far and which way in the words it gave, said as from Google, not the plan.");
    expect(one).not.toContain("once or twice");
    expect(one).toContain("web_search may add what one of them is, in one clause: never where it is, never a place the tool did not return, and never a length, a size or a price of one thing said of another.");
    expect(one).toContain('No street for any place, the hotel\'s own included ("on your street").');
    expect(one).toContain("When places_near_hotel gives an error, say in a few words that Wander couldn't measure from the hotel just now, then web_search what is near that hotel's address.");
    expect(one).not.toContain("places_near_me measures from their phone only");
  });
  it("the length rule reads 80 and 100", () => {
    expect(one).toContain("A question about the day: under 80 words, everything counted.");
    expect(one).toContain("what a place is like and what's near the hotel: under 100 words, at most three things");
    expect(one).not.toMatch(/under (90|110) words/);
  });
  it("the tool is sent on a plan trip, right after places_near_me, and is not in Japan's list", async () => {
    sentToModel.length = 0;
    await askChat("What's near our hotel?");
    const names = (sentToModel[0].tools as any[]).map((t) => t.name);
    expect(names.indexOf("places_near_hotel")).toBe(names.indexOf("places_near_me") + 1);
    expect((scoutTools as any[]).map((t) => t.name)).not.toContain("places_near_hotel");
    const tool = (sentToModel[0].tools as any[]).find((t) => t.name === "places_near_hotel");
    expect(tool.input_schema.required).toEqual(["kind"]);
    expect(tool.description).toContain("never from their phone");
  });
});

// Batch 236 E (Dec 21 2026): a traveler slept in, 10:30 AM Tue Dec 22, and asked Scout where the others were and how
// to get there. A fresh reader found the answer came to "text your family": the bullet said only "what the plan has
// for them now; a text to them finds out". A guide answers with the plan: what they are doing now and where, what is
// next and when, a button to go there, and a text last.
describe("F15 \"where is everyone?\" is answered from the plan, as a guide would (236 E)", () => {
  const one = () => PLAN_BLOCK.replace(/\n  /g, " ");
  const bullet = () => one().slice(one().indexOf('- "Where is everyone?"'), one().indexOf('- "What are we doing today?"'));
  it("one clause first: Wander can't see where anyone is", () => {
    expect(bullet()).toContain("one clause first, that Wander can't see where anyone is.");
  });
  it("then the line under way, by its name, its place and when it began; then the next and its time", () => {
    expect(bullet()).toContain("The line under way for them, by its name and its place, and the time it began;");
    expect(bullet()).toContain("then their next line and its time, so the person can meet them there instead.");
  });
  it("a direction button to the place the plan holds; none for a line with no place, and never a guess", () => {
    expect(bullet()).toContain("Call directions to the place of the line under way, as GETTING THERE gives it;");
    // (Batch 239: "no place" only when the line's own words name none; a place they name is said, with a search)
    expect(bullet()).toContain("A line whose words name no place: say the line and that the plan holds no address for it, never a guess at where it is and never a button for it.");
  });
  it("Wander works out what is under way; Scout reads it (E2)", () => {
    expect(bullet()).toContain(`as RIGHT NOW's "Where the others are by the plan" gives it: read it there, and never work out for yourself which line is under way.`);
    expect(bullet()).not.toContain("the last of their lines today that has begun");
  });
  it("nothing under way: what began last and what is next", () => {
    expect(bullet()).toContain("Nothing under way: the line that began last and the next one, with its time.");
  });
  it("a text comes last and short, never as the answer", () => {
    expect(bullet().trim().endsWith("Last, in a few words: a text to them confirms it.")).toBe(true);
    expect(bullet()).not.toContain("a text to them finds out");
  });
  it("the bullet has no dash inside a sentence", () => {
    expect(bullet()).not.toMatch(/[–—]| - /);
  });
});
