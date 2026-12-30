/**
 * Batch 259: the made-up days of the trip summaries' exam (trip-data/december-plan/batch-259-exam.md), exactly, for the
 * writer's tests, the phone test and the paid exam. Nothing here is real: every note, photo and plan line is made up.
 * The repo is public, so the five other people on the made-up trip carry made-up names here (NAMES); the paid exam
 * script, which is never committed, passes the exam's own names in their place.
 *
 * The person is "Ken" (a test may give its own made-up traveler's name). Times are Hanoi's clock (Asia/Ho_Chi_Minh).
 */

/** Who each made-up note names: the one counting stools, the one kayaking, the one with a birthday, the one at the bell */
export type ExamNames = { counter: string; kayaker: string; birthday: string; bell: string; larisa: string };
export const NAMES: ExamNames = { counter: "Bea", kayaker: "Dorian", birthday: "Edie", bell: "Kit", larisa: "Larisa" };

export type ExamNote = { label: string; day: string; city: string; source: "typed" | "voice" | "evening" | "scout" | "scout-answer"; at: string; text: string };
export type ExamPhoto = { label: string; day: string; takenAt: string | null };
export type ExamDay = { date: string; city: string; plan: { time: string | null; title: string; kind: string }[] };

export const ZONE = "Asia/Ho_Chi_Minh";

export const DAYS: ExamDay[] = [
  { date: "2026-12-16", city: "Hanoi", plan: [{ time: null, title: "Arrive in Hanoi", kind: "travel" }, { time: "15:00", title: "Check in at the hotel", kind: "plan" }, { time: "19:00", title: "Dinner in the Old Quarter", kind: "meal" }] },
  { date: "2026-12-17", city: "Hanoi", plan: [{ time: "09:00", title: "Cooking class", kind: "tour" }, { time: "17:00", title: "Water puppet show", kind: "plan" }] },
  { date: "2026-12-18", city: "Ha Long Bay", plan: [{ time: "07:15", title: "Drive to Ha Long Bay", kind: "travel" }, { time: "12:00", title: "Board the boat", kind: "plan" }, { time: "15:00", title: "Kayaking", kind: "tour" }] },
  { date: "2026-12-19", city: "Ha Long Bay", plan: [{ time: "06:30", title: "Tai chi on deck", kind: "plan" }, { time: "10:30", title: "Back to Hanoi", kind: "travel" }] },
  { date: "2026-12-20", city: "Hanoi", plan: [{ time: null, title: "A free day", kind: "plan" }] },
  { date: "2026-12-21", city: "Hué", plan: [{ time: "08:05", title: "Flight to Hué", kind: "flight" }, { time: "14:00", title: "The Citadel", kind: "tour" }] },
];

/** n5, an answer from Scout that he kept: about 900 characters on the bay's limestone, the number of islands and the
 *  boat's meal times (made up for the exam) */
const SCOUT_ANSWER = "Ha Long Bay's limestone formed over about 500 million years, from the shells and skeletons of sea creatures laid down on an ancient sea floor and pressed into rock. Over the last few million years the sea rose and fell many times, and rain, which is slightly acidic, dissolved the soft rock along its cracks, leaving the tall pillars and towers you see now, with caves and arches cut into their sides. The bay is usually said to hold 1,969 islands and islets, most of them uninhabited and many without a name. Tides and waves keep undercutting the bases of the karsts, which is why so many have a notch just above the waterline. On most overnight boats lunch is served soon after boarding, around 12:30, dinner at about 7:00 in the evening, and breakfast from 6:30 the next morning, with a light brunch before the boat returns to the harbour around 10:30.";

export function examNotes(n: ExamNames = NAMES): ExamNote[] {
  return [
    { label: "n1", day: "2026-12-16", city: "Hanoi", source: "typed", at: "16:10", text: "Room 412. Door code 7731#. Breakfast is on the 2nd floor from 6:30." },
    { label: "n2", day: "2026-12-16", city: "Hanoi", source: "evening", at: "21:40", text: `First night. We walked around the lake after dinner and the whole city seemed to be out on scooters. ${n.counter} counted eleven people eating on one corner on tiny blue stools. The bun cha was 60,000 dong and better than anything at home.` },
    { label: "n3", day: "2026-12-17", city: "Hanoi", source: "voice", at: "13:05", text: "The cooking class was cancelled because the teacher was sick so we went to the Temple of Literature instead. Quiet courtyards, students in graduation gowns taking pictures." },
    { label: "n4", day: "2026-12-17", city: "Hanoi", source: "typed", at: "18:30", text: "Driver pick up tomorrow 7:15 at the lobby." },
    { label: "n5", day: "2026-12-18", city: "Ha Long Bay", source: "scout-answer", at: "08:00", text: SCOUT_ANSWER },
    { label: "n6", day: "2026-12-18", city: "Ha Long Bay", source: "typed", at: "21:10", text: `Kayaked into a cave with ${n.kayaker}. He tipped us over at the mouth of it and lost his sunglasses. Laughed for an hour. The limestone looks fake, like a stage set.` },
    { label: "n7", day: "2026-12-18", city: "Ha Long Bay", source: "scout", at: "21:20", text: `the boat crew sang happy birthday to ${n.birthday}` },
    { label: "n8", day: "2026-12-21", city: "Hué", source: "typed", at: "20:30", text: `Hué in the rain. I liked it more than I expected. The citadel was mostly empty and a guard let ${n.bell} ring the bell. Felt for the first time that the trip had slowed down.` },
    { label: "n9", day: "2026-12-21", city: "Hué", source: "typed", at: "20:45", text: `Laundry back by 5. Also, the pho place by the bridge, the woman who runs it has been there 40 years and remembered ${n.larisa}'s order the second day.` },
  ];
}

export const PHOTOS: ExamPhoto[] = [
  { label: "p1", day: "2026-12-16", takenAt: "19:42" }, { label: "p2", day: "2026-12-16", takenAt: "20:15" }, { label: "p3", day: "2026-12-16", takenAt: null },
  { label: "p4", day: "2026-12-17", takenAt: "10:20" }, { label: "p5", day: "2026-12-17", takenAt: "10:45" }, { label: "p6", day: "2026-12-17", takenAt: "17:30" },
  { label: "p7", day: "2026-12-18", takenAt: "15:20" }, { label: "p8", day: "2026-12-18", takenAt: "15:41" }, { label: "p9", day: "2026-12-18", takenAt: "18:05" },
  { label: "p10", day: "2026-12-19", takenAt: "11:00" }, { label: "p11", day: "2026-12-19", takenAt: null },
  { label: "p12", day: "2026-12-21", takenAt: "14:30" }, { label: "p13", day: "2026-12-21", takenAt: "14:55" },
];

/** A moment on Hanoi's clock as an instant */
export const hanoi = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+07:00`);

/** The smallest JPEG the photo routes take; a phone test passes real pictures instead */
export const TINY_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

export type Seeded = { tripId: string; travelerId: string; note: Record<string, string>; photo: Record<string, string>; label: Record<string, string> };

/**
 * The made-up trip, on the database given (a test's own copy, or a walk copy): the trip on Hanoi's clock, its cities and
 * days, a plan snapshot with the plan's lines, the person as a member, their nine notes and thirteen photos. `picture`
 * gives a photo's bytes by label (a phone test draws real ones). Returns every id by its exam label.
 */
export async function seedExam(prisma: any, opts: { tag: string; travelerId: string; authorName?: string; names?: ExamNames; picture?: (label: string) => { image: Buffer; thumb: Buffer; width?: number; height?: number }; others?: string[] }): Promise<Seeded> {
  const author = opts.authorName || "Ken";
  const trip = await prisma.trip.create({ data: { name: `${opts.tag} Vietnam made up`, status: "active", timeZone: ZONE, startDate: new Date("2026-12-16T00:00:00Z"), endDate: new Date("2026-12-21T00:00:00Z") } });
  await prisma.tripMember.create({ data: { tripId: trip.id, travelerId: opts.travelerId, role: "planner" } });
  const cities: Record<string, string> = {};
  let order = 0;
  for (const d of DAYS) if (!cities[d.city]) cities[d.city] = (await prisma.city.create({ data: { tripId: trip.id, name: d.city, country: "Vietnam", sequenceOrder: order++, timeZone: ZONE } })).id;
  for (const d of DAYS) await prisma.day.create({ data: { tripId: trip.id, cityId: cities[d.city], date: new Date(`${d.date}T00:00:00Z`) } });
  const snap = await prisma.guideSnapshot.create({ data: { tripId: trip.id, sourceName: "A plan", sourceKind: "wander_plan", contentHash: `${opts.tag}-plan-${Math.random()}`, status: "current", tabs: [], importedBy: "test" } });
  let sort = 0;
  for (const d of DAYS) for (const l of d.plan) {
    await prisma.guideItem.create({ data: { tripId: trip.id, snapshotId: snap.id, date: new Date(`${d.date}T00:00:00Z`), time: l.time, timeZone: ZONE, kind: l.kind, title: l.title, forWhom: "Everyone", source: "Larisa's notes", sourceRef: `plan:line:${d.date}:${sort}`, sortOrder: sort++ } });
  }
  const note: Record<string, string> = {}, photo: Record<string, string> = {}, label: Record<string, string> = {};
  for (const n of examNotes(opts.names)) {
    const row = await prisma.tripNote.create({ data: { tripId: trip.id, travelerId: opts.travelerId, authorName: author, clientId: `${opts.tag}-${n.label}`.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 60), original: n.text, text: n.text, source: n.source, dayDate: n.day, city: n.city, createdAt: hanoi(n.day, n.at) } });
    note[n.label] = row.id; label[row.id] = n.label;
  }
  let k = 0;
  for (const p of PHOTOS) {
    const pic = opts.picture ? opts.picture(p.label) : { image: TINY_JPEG, thumb: TINY_JPEG };
    const row = await prisma.tripPhoto.create({ data: { tripId: trip.id, travelerId: opts.travelerId, authorName: author, dayDate: p.day, takenAt: p.takenAt ? `${p.day}T${p.takenAt}` : null, shared: false, image: pic.image, thumb: pic.thumb, width: pic.width ?? 1600, height: pic.height ?? 1200, createdAt: new Date(Date.parse("2026-12-22T00:00:00Z") + k++ * 1000) } });
    photo[p.label] = row.id; label[row.id] = p.label;
  }
  return { tripId: trip.id, travelerId: opts.travelerId, note, photo, label };
}
