/**
 * Wander functional check — run after EVERY deploy, against production:
 *
 *   npx tsx test-functional.ts
 *
 * Real HTTP requests to the live app. Exit 0 = every check passed; anything else = the deploy is broken.
 *
 * Signed-in checks use a personal sign-in link, read from WANDER_TEST_LINK in backend/.env
 * (never commit it — the repository is public). Without it, only the public checks run.
 *
 * Read-only by design: nothing here creates, edits, or deletes trip data. It never attempts a
 * delete against production, even one that should be refused — backend/tests covers that on a
 * throwaway database copy.
 */
import fs from "fs";

/** Reads one setting from backend/.env (only that line — no other secrets are loaded). */
function setting(name: string): string {
  if (process.env[name]) return process.env[name]!;
  try {
    const env = fs.readFileSync(new URL("./backend/.env", import.meta.url), "utf-8");
    const m = env.match(new RegExp(`^${name}=["']?([^"'\\n]*)["']?$`, "m"));
    return m ? m[1].trim() : "";
  } catch {
    return "";
  }
}

const BASE = (setting("WANDER_URL") || "https://wander.up.railway.app").replace(/\/$/, "");
const LINK = setting("WANDER_TEST_LINK");

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

async function get(path: string, token?: string) {
  const r = await fetch(`${BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const text = await r.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text };
}

async function post(path: string, body: unknown, token?: string) {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  let json: any = null;
  try { json = await r.json(); } catch {}
  return { status: r.status, json };
}

async function main() {
  console.log(`Checking ${BASE}\n`);

  // ── The app loads ──
  const home = await get("/");
  const bundle = home.text.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/)?.[0];
  check("Home page loads and names its app bundle", home.status === 200 && !!bundle, bundle || `status ${home.status}`);
  if (bundle) {
    const app = await get(bundle);
    check("App bundle downloads", app.status === 200);
    // (Batch 174, Dec 11 2026: the weather, day by day, opened from Home's row at /weather)
    // (Batch 175, Dec 11 2026: redrawn for planning, the whole trip on one scale, same monthly averages folded to a line)
    check("The app holds the weather page, the whole trip on one scale", app.text.includes("Weather, day by day") && app.text.includes("all on one scale") && app.text.includes("no forecast reaches those days yet"));
    // (Batch 185, Dec 12 2026: the to-do form's reminder)
    check("The to-do form offers a reminder on their phone", app.text.includes("Remind on their phone (optional)"));
    // (Batch 263, Dec 31 2026: what the phone keeps with no signal, and the sheet that says so)
    check("The app holds \"With no signal\": what this phone keeps, and what needs signal", app.text.includes("With no signal") && app.text.includes("These need signal") && app.text.includes("The plan is still under Today."));
    const sw = await get("/sw.js");
    check("The service worker never saves one person's own list of papers for the next person", sw.status === 200 && /searchParams\.get\(.phone.\)/.test(sw.text), `status ${sw.status}`);
    // (Batch 220, Dec 18 2026: following a trip from home)
    check("The app holds following from home: the choice on People and Home's line", app.text.includes("Following from home") && app.text.includes("You're following "));
    // (Batch 254, Dec 27 2026: a real place on a day)
    check("The app holds adding a real place to a day", app.text.includes("Add a place or a plan") && app.text.includes("Find this place") && app.text.includes("come along if you like"));
  }
  const weatherPage = await get("/weather");
  check("The weather page's address loads the app", weatherPage.status === 200 && !!bundle && weatherPage.text.includes(bundle), `status ${weatherPage.status}`);

  // ── Sign-in is protected ──
  const methods = await get("/api/auth/login-methods");
  check("Tapping a name does not sign anyone in", methods.json?.nameLogin === false, JSON.stringify(methods.json));
  check("Face ID sign-in is offered", methods.json?.passkey === true);
  const nameLogin = await post("/api/auth/login", { code: "Ken" });
  check("Name sign-in is refused", nameLogin.status === 403 || nameLogin.status === 400, `status ${nameLogin.status}`);
  const options = await post("/api/auth/passkey/login-options", {});
  check("Face ID sign-in starts for this site", options.status === 200 && options.json?.options?.rpId === new URL(BASE).hostname,
    `status ${options.status}, rpId ${options.json?.options?.rpId}`);
  check("Trips are private without sign-in", (await get("/api/trips")).status === 401);
  // (Convert's rates, Nov 22 2026: the route exists and asks for sign-in; signed in, prod-menu-walk reads its figures)
  check("Convert's rates ask for sign-in", (await get("/api/rates")).status === 401);
  check("Guide pictures refuse a link without a valid signature",
    [401, 403, 404].includes((await get("/api/guide/picture/x/y?t=forged")).status));

  if (!LINK) {
    console.log("\nSKIP  Signed-in checks — set WANDER_TEST_LINK in backend/.env to a personal sign-in link.");
  } else {
    const linkToken = LINK.split("/join/")[1] || LINK;
    const joined = await post(`/api/auth/join/${linkToken}`, {});
    const token: string | undefined = joined.json?.token;
    check("Personal link signs in", joined.status === 200 && !!token, `status ${joined.status}`);
    if (token) {
      const me = await get("/api/auth/me", token);
      check("Signed in as a real traveler", me.status === 200 && !!me.json?.displayName, me.json?.displayName);
      // (Batch 220: only someone following from home is given whose trip they follow; everyone else's Wander is whole)
      check("Someone on the trip is not treated as following from home", me.status === 200 && me.json?.follows === undefined, String(me.json?.follows));

      const active = await get("/api/trips/active", token);
      const trip = active.json;
      // (Dec 4 2026: the link is Instinct's, Ken's AI reviewer, on the trip people use now: December's plan. A Guide
      // trip keeps every Guide check; a plan trip skips the Guide's own reading and pictures, and its to-dos may fall
      // before the trip, as a hotel's free cancellation does.)
      const guideTrip = /^From Larisa's Guide/.test(trip?.tagline || "");
      check("The open trip is Larisa's Guide or the plan", active.status === 200 && (guideTrip || /^The plan /.test(trip?.tagline || "")), trip?.tagline);
      check("The trip keeps its time zone", !!trip?.timeZone, trip?.timeZone);
      // (Batch 220: the gate that keeps papers from someone following from home lets the people on the trip through)
      const papersNow = await get(`/api/papers/trip/${trip?.id}`, token);
      check("Papers still answer for someone on the trip", papersNow.status === 200, `status ${papersNow.status}`);
      // Each person's own current trip (Nov 16 2026): the list carries when this person chose each trip
      const mine = await get("/api/trips", token);
      check("My trips list says when I chose each one", mine.status === 200 && Array.isArray(mine.json) && mine.json.every((t: any) => "myOpenedAt" in t), `status ${mine.status}`);

      if (trip?.id) {
        if (guideTrip) {
          const status = await get(`/api/guide/status/${trip.id}`, token);
          const current = status.json?.current;
          check("A current reading of the Guide exists", status.status === 200 && !!current?.sourceName, current?.sourceName);
          check("That reading was accepted", current?.report?.accepted === true);
        }

        const items = await get(`/api/guide/items/${trip.id}`, token);
        const list: any[] = Array.isArray(items.json) ? items.json : [];
        check("The Guide's day-by-day items are there", items.status === 200 && list.length >= 20, `${list.length} items`);
        check("Every item says where in the Guide it came from", list.length > 0 && list.every((i) => i.source && i.sourceRef));
        // (a Guide trip only: December's plan keeps no booking codes, by design — her reservation numbers stay out of Wander)
        if (guideTrip) check("Flights carry their confirmation codes", list.some((i) => i.kind === "flight" && i.confirmation));
        else check("Flights are there", list.some((i) => i.kind === "flight"));
        check("Deadlines are there", list.some((i) => i.kind === "deadline"));
        const dates = list.filter((i) => i.date && (guideTrip || i.kind !== "deadline")).map((i) => i.date.slice(0, 10)).sort();
        check("Items span the trip's dates", dates.length > 0 && dates[0] >= (trip.startDate || "").slice(0, 10) && dates[dates.length - 1] <= (trip.endDate || "").slice(0, 10),
          `${dates[0]} → ${dates[dates.length - 1]}`);

        const stays = await get(`/api/accommodations/trip/${trip.id}`, token);
        const hotels: any[] = Array.isArray(stays.json) ? stays.json : [];
        check("Every hotel has check-in and check-out dates", hotels.length > 0 && hotels.every((h) => h.checkInDate && h.checkOutDate), `${hotels.length} hotels`);

        if (guideTrip) {
          const pictures = await get(`/api/guide/pictures/${trip.id}`, token);
          const first = (Array.isArray(pictures.json) ? pictures.json : []).flatMap((t: any) => t.pictures)[0];
          check("Guide pictures are listed", !!first);
          if (first) check("A picture opens from its signed link", (await get(first.url)).status === 200);
        }
      }

      // Wander never writes to a Google Sheet
      for (const path of ["/api/sheets-sync/push", "/api/sheets-sync/pull", "/api/sheets-sync/import"]) {
        const r = await post(path, {}, token);
        check(`No sheet-writing route: ${path}`, r.status === 404, `status ${r.status}`);
      }
      // (Batch 185, Dec 12 2026: a to-do's reminder at a set time — one already past is refused, and nothing is added)
      if (trip?.id) {
        const past = await post("/api/sheets-sync/actions", { tripId: trip.id, action: "Functional check: never added", remindAt: "2020-01-01T08:00" }, token);
        check("A reminder time already past is refused, nothing added", past.status === 400 && past.json?.error === "That time has already passed.", `status ${past.status}`);
        check("Cards waiting for me can be read", (await get("/api/alerts/pending", token)).status === 200);
        // (Batch 254, Dec 27 2026: plans added to a day can hold a real place; the list reads the new place columns,
        // so a missing schema push fails here. The finder is never called: it would spend a Maps search each deploy.)
        check("Plans added to a day ask for sign-in", (await get(`/api/day-choices/${trip.id}`)).status === 401);
        const added = await get(`/api/day-choices/${trip.id}`, token);
        check("Plans added to a day can be read, places and all", added.status === 200 && Array.isArray(added.json), `status ${added.status}`);
        // (Batch 259, Dec 30 2026: trip summaries; the list reads the two new tables, so a missing schema push fails
        // here. None is written: a summary is a paid writer's run and a person's own. Batch 264, Jan 1 2027: the same
        // address now answers with Scout's story of the trip, or with no story yet; nothing is told here.)
        check("Trip summaries ask for sign-in", (await get(`/api/trip-summaries/trip/${trip.id}`)).status === 401);
        const sums = await get(`/api/trip-summaries/trip/${trip.id}`, token);
        check("Scout's story of my trip can be read, told or not yet", sums.status === 200 && !!sums.json && "story" in sums.json && "tripOver" in sums.json, `status ${sums.status}`);
      }
    }
  }

  console.log(`\n${passed}/${passed + failed} checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error("CHECK CRASHED:", e.message); process.exit(2); });
