import { planSourceNames } from "./guideDisplay";
import { START_SIMPLE } from "./startSimple";

// Each paragraph that speaks of Larisa has her own version, written as sentences — to Larisa it's "your Guide"
// (round 13: swapping her name for "you" by rule produced "Ask you or Ken" and "your Guide is the plan." mid-text)
const sheetSections = (mine: boolean, meName: string) => [
  {
    id: "quick-start",
    title: "Quick Start",
    body: `${mine ? "Wander shows your Guide, your trip spreadsheet, on your phone, arranged by day." : "Wander shows Larisa's Guide, her trip spreadsheet, on your phone, arranged by day."}

**Home** opens on what matters now. Under the trip's dates is today's weather, and **Go to today ›** opens today's full page. Below that: today, where you sleep tonight, tomorrow, and any deadlines coming up. Tap any day on the calendar to see that day.

Along the bottom: **Today** (all of today: ${mine ? "your" : "Larisa's"} plan by the clock, its places, Play the day, and a maroon button for what's next and how to get there), **Notes** (what you want to remember, every word kept), **Budget** (what each couple has paid for the group, and who pays next: KL for Ken & Larisa, AJ for Julie & Andy, as Budget names them), and **Scout**, which you can ask anything about the trip. **日 Phrases** at the right end opens Japanese phrases. To-dos and deadlines open from Home.`,
  },
  {
    id: "getting-around",
    title: "A Day",
    body: mine
      ? `A day shows everything your Guide says for that date, in time order: flights, meetings, tours, meals, check-ins and check-outs, deadlines, and where everyone sleeps that night. Each line says where in your Guide it came from, and the bottom says when Wander last read it.

Near the top is the weather where you sleep that night. More than a week away, it's an early outlook.

When you wrote a detailed plan for the day, **Your plan for the day** comes next, in your order and with your times. When the group splits up, each line says who it's for. Where you list a few places for one time, anyone can tap **We're going here** on the one they choose. Everyone sees it as the group's pick, and your Guide stays as you wrote it.

The arrows at the top move a day at a time. **‹ Back** goes back where you came from.

**+ Add a place or a plan** puts a plan of your own on it, like "Ken and Andy: Musée Tomo at 3." Everyone sees it, marked as added in Wander, and your Guide doesn't change.`
      : `A day shows everything Larisa's Guide says for that date, in time order: flights, meetings, tours, meals, check-ins and check-outs, deadlines, and where everyone sleeps that night. Each line says where in the Guide it came from, and the bottom says when Wander last read the Guide.

Near the top is the weather where you sleep that night. More than a week away, it's an early outlook.

When Larisa wrote a detailed plan for the day, **Larisa's plan for the day** comes next, in her order and with her times. When the group splits up, each line says who it's for. Where she lists a few places for one time, tap **We're going here** on the one you choose. Everyone sees it as the group's pick, and her Guide stays as she wrote it.

The arrows at the top move a day at a time. **‹ Back** goes back where you came from.

**+ Add a place or a plan** puts your own plan on it, like "Ken and Andy: Musée Tomo at 3." Everyone sees it, marked as added in Wander. **Tell Larisa** sends it to her as a message, already written.`,
  },
  {
    id: "travel-days",
    title: "What's next",
    body: `On today's page, the maroon button just above the bar says where ${mine ? "your" : "Larisa's"} plan has you right now, or what's next and how long until it. Tap it to go to that line on the page. **Get there** under the line opens Google Maps from where you're standing, walking, by train, or with a route to show a taxi driver. In the evening, the button takes you to tonight's hotel and tomorrow.`,
  },
  {
    id: "phrases",
    title: "Japanese Phrases",
    body: `Tap **日 Phrases** at the right end of the bar along the bottom, on any screen. The card has the phrases you'll use most, like "Excuse me" and "Check, please", with how to say each one. Ask Scout how to say something and it's added to the card for everyone, first on yours.

**Edit** on the card puts the phrases in your order (↑ and ↓) and takes off the ones you don't need. Your order is yours alone. **Put back** brings back anything you removed.`,
  },
  {
    id: "chat",
    title: "Scout, Your Travel Companion",
    body: `Scout has read the whole Guide, including the pasted emails and booking screenshots, and knows what day and time it is where you are. It answers from the Guide first and tells you so. If the Guide doesn't have something, Scout says that. It can also look things up online. It never changes the plan.

_"Where are we sleeping tonight?"_
_"What time is dinner, and what should I wear?"_
_"Any deadlines this week?"_
_"Anywhere for coffee near here?"_

You can type, tap a question, or tap the microphone and talk. Tap it again when you're done, and your words wait in the box until you send them.

Send Scout a photo or a file, like a menu, a sign, a ticket or a PDF. On a phone, tap the camera beside the box to take a photo. It goes to Scout and stays out of your photo library. Tap the paperclip to choose a photo or a file you already have, or paste it into the box. Ask it to keep a receipt or a ticket, and it goes in your Notes under the day it belongs to.

When Scout needs to know where you are, tap **Use my location** under its answer. Under every answer are **Copy** and **Read aloud**.

Scout sees only the last few messages of today's conversation. To keep an answer, like a list of breakfast places, say "remember that": it goes in your Notes, marked "kept from Scout". Later, any day, ask "What was that list?" or "Bring back what we talked about" and Scout finds it in your Notes. Telling Scout something works the same way: "Remember that the food hall closes at 8."`,
  },
  {
    id: "the-guide",
    title: "Where the Plan Lives",
    body: mine
      ? `Your Guide is the plan. Wander reads a copy of it and never changes it. Where your Guide still has an open question, like two hotels for one night or a "maybe" day trip, Wander shows it as open.

If you've changed something lately, Wander may not have read your latest version yet. The bottom of each day says when it last did.

Trains come from a second place: Ken's rail sheet, which he keeps with AI help. A day's "Trains" part shows its bookings, with seats, reservation numbers and its own notes, and the ticket pickup at Shin-Osaka has its own step-by-step page. Wander reads that sheet every few minutes and never changes it. Where it and your Guide disagree, Wander shows both.`
      : `Larisa's Guide is the plan. Wander reads a copy of it and never changes it. Where the Guide still has an open question, like two hotels for one night or a "maybe" day trip, Wander shows it as open.

If something in Wander looks different from what Larisa told you, trust Larisa. Wander may not have read her latest version yet.

Trains come from a second place: ${/^ken$/i.test(meName) ? "your rail sheet, which you keep" : "Ken's rail sheet, which he keeps"} with AI help. A day's "Trains" part shows its bookings, with seats, reservation numbers and its own notes, and the ticket pickup at Shin-Osaka has its own step-by-step page. Wander reads that sheet every few minutes and never changes it. Where it and Larisa's Guide disagree, Wander shows both.`,
  },
  {
    id: "notes",
    title: "Your Own Notes",
    body: `**Notes** keeps what you want to remember of the trip, every word as you type or say it, on the day it's about. Only you see a note unless you share it with the trip. You can also tell Scout what happened ("we came here because our guide drove us, so we saw Arita too"), and it keeps your words in your Notes for that day.

To write about another day, choose it under **Day**, or tap **+ Add a note for this day** on that day's page, or tell Scout which day it's about.

Choose **Everyone's**, **Mine**, **From others** or **Scout** to see whose notes. **Export mine** saves your notes as a text file, with or without what Scout kept for you.

**Keep a paper**, under the writing box in Notes, keeps a photo of a receipt, a ticket or a booking on the day it belongs to, so you needn't carry the paper. ${mine ? "Ken sees yours, and you see his." : /^ken$/i.test(meName) ? "Larisa sees yours, and you see hers." : "Only you see yours."} Tap one to see it full screen, pinch to zoom in, and choose who sees it. Share one with everyone, a hotel's welcome sheet say, and the others see a card about it the next time they open Wander.`,
  },
  {
    id: "no-signal",
    title: "No Signal",
    // (Batch 263: what the phone keeps, with nothing to set up — lib/phoneKeeper.ts; the sheet is components/PhoneHolds)
    body: `Nothing to set up. Whenever Wander is open with signal, it keeps on this phone the plan for every day from today on, your notes, every paper you kept or that is shared with you, papers for immigration and the phrase card. With no signal, Wander shows them and says when they were saved; tap that line, or Settings → With no signal, to see what this phone has. Scout's answers, passport and visa details, maps and most photos need signal.`,
  },
  {
    id: "travel-info",
    title: "Your Travel Info",
    // (the new Home's top has no name to tap: the profile opens from Settings, Batch 236 A)
    body: `${START_SIMPLE ? "Tap the gear at the top of Home, then **Your profile**." : "Tap your name at the top of Home for your Profile."} Passport, visa and insurance details go in your vault, which opens with a PIN you choose (or Face ID). No one else sees those details, and Scout never reads them out.`,
  },
  {
    id: "feedback",
    title: "Making Wander Work Better for You",
    body: `Wander was just born. And Claude seems to make most additions and changes possible. So if you want anything new or different, tell Ken. And he will try. And he will pray.`,
  },
  // (last: everyone reading this is already in — Ken, Oct 13: "They are in now and can't read it unless they are in
  // already!" What's left is a new phone, and letting someone else in)
  {
    id: "getting-in",
    title: "A New Phone, or Someone New",
    body: mine
      ? `A new phone of your own? Make a new invite from **Settings → People on this trip**, or ask Ken to. Once Face ID is set up on the new phone, the old link stops working, so an old message can't be used by anyone else.

Letting someone in: **Settings → People on this trip → + Add someone**. Type their name, pick the trip, and show them the code. Their iPhone's camera opens it in Safari, where they tap **Let's go** and set up Face ID, and Wander shows them how to put it on their Home Screen.`
      : `A new phone? Ask Ken or Larisa for a new invite; they make it from **Settings → People on this trip**. Once Face ID is set up on the new phone, your old link stops working, so an old message can't be used by anyone else.

${/^ken$/i.test(meName) ? "Letting someone in" : "Letting someone in (Ken and Larisa)"}: **Settings → People on this trip → + Add someone**. Type their name, pick the trip, and show them the code. Their iPhone's camera opens it in Safari, where they tap **Let's go** and set up Face ID, and Wander shows them how to put it on their Home Screen.`,
  },
];

/** "A, B and C" */
const joined = (names: string[]) => (names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/**
 * The help page on a trip built from a plan (S2d, Nov 17 2026). Sections and order as a sheet trip's; the paragraphs that
 * say "Guide", "sheet", "tab" or "Larisa's plan" are the plan's words, and every other paragraph is today's, word for word.
 */
const planSections = (mine: boolean, meName: string, sources: string[], japan: boolean) => {
  const sheet = sheetSections(mine, meName);
  const named = planSourceNames(sources, meName);
  const paragraphs = (id: string) => sheet.find((s) => s.id === id)!.body.split("\n\n");
  const lives = named.length
    ? `The plan is built from ${joined(named)}. Wander never changes ${named.length === 1 ? "it" : named.length === 2 ? "either" : "any of them"}. Where something is still open, Wander shows it as open.`
    : "Wander holds the trip's plan. Where something is still open, Wander shows it as open.";
  const bodies: Record<string, string> = {
    "quick-start": `Wander shows the trip's plan on your phone, arranged by day.

**Home** opens on what matters now. Before the trip, that's your first day, and **See the day ›** opens its full page. Once you're traveling, it's today, where you sleep tonight, and tomorrow, and **Go to today ›** opens today's full page. Tap any day on the calendar to see that day.

Along the bottom: **Today** (all of today by the clock, and on a day with times a maroon button for what's next and how to get there), **Notes** (what you want to remember, every word kept), **Budget** (what's been paid for the group, and who pays next), and **Scout**, which you can ask anything about the trip. **Convert** says what a local price is in dollars. **Phrases** at the right end opens a card of phrases for the country you're in. To-dos open from Home.

To open Wander from your Home Screen, set up Face ID first: **Settings → Set up Face ID on this phone**. Home then shows the three steps.`,
    "getting-around": `A day shows everything the plan has for that date, in time order: flights, meetings, tours, meals, check-ins and check-outs, and where you sleep that night. Each line says where it came from, and the bottom says when the plan was last updated.

The arrows at the top move a day at a time. The word at the top left, like **‹ Home**, goes back where you came from.

**+ Add a place or a plan** puts your own plan on it, like "Ken and Larisa: the night market at 7." Type a café's or a restaurant's name and tap **Find this place** to put the real place there, with its hours that day, its address and the way to it. Everyone sees it, marked as added by you. Home's today ends with the same link.`,
    "travel-days": `On today's page, when the day has times, the maroon button just above the bar says where the plan has you right now, or what's next and how long until it. Tap it to go to that line on the page. **Walk** and **Taxi** under the line open Google Maps from where you're standing.${japan ? " In Japan there is **Train** as well." : ""} In the evening, the button takes you to tonight's hotel and tomorrow. On a day Backroads leads, they set the times as the day goes, so the button comes in the evening.`,
    chat: [
      "Scout has read the whole plan and knows what day and time it is where you are. It answers from the plan first and tells you so. If the plan doesn't have something, Scout says that. It can also look things up online. It never changes the plan.",
      `_"Where are we sleeping tonight?"_
_"What time do we meet Backroads?"_
_"${japan ? "When do we land in Tokyo?" : "When do we fly to Hué?"}"_
_"Anywhere for coffee near here?"_`,
      ...paragraphs("chat").slice(2),
    ].join("\n\n"),
    "the-guide": `${lives}

${mine ? "If something in Wander looks different from your notes, your notes are right. Wander may not have your latest yet." : "If something in Wander looks different from what Larisa told you, trust Larisa. Wander may not have her latest yet."}`,
    notes: [
      paragraphs("notes")[0].replace("we came here because our guide drove us, so we saw Arita too", "our guide took us to her family's noodle shop"),
      paragraphs("notes")[1],
      // (where photos are added, Dec 17 2026: a day's notes and photos are one section, and Today and Notes each have
      // the button. A plan trip's only: a sheet trip's Help is held word for word by plan-words-phone.test.ts D6)
      // (Batch 221: every photo on one page, choosing many, and saving someone else's. Batch 219: cropping your own.
      // Batch 247: a collage from several. Batch 248: deleting several. Batch 252: the send button, and a day with none)
      "Your photos go on the day too. Tap **+ Add photos** at the top of Today, under the writing box in Notes, or at the bottom of a day's page, where the day's notes and photos are together. A photo is just yours unless you share it with the trip. **All photos**, beside a day's photos, shows every photo you can see, newest day first. A day of the trip with no photos yet says so there, with **Add** beside it. To share many at once, tap **Select**, then tap each photo, or **Select this day**, or **Select all**, and tap **Share with the trip** or **Keep just for me**. On a photo someone else shared, **Save to my Photos** puts a copy in your iPhone's photo library. Touch and hold a shared photo to react with any emoji. You can also write a few words under it. Open one of your own photos and tap **Crop** to pull in its sides or corners, and the whole photo is kept in case you want it back. To make one picture from several, tap **Select**, choose 2 to 9 photos, and tap **Make a collage**. To text photos home or put them in your iPhone's Photos, open one and tap the send button at the top, or tap **Select**, choose them, and tap **Send or save**. To delete several of your own photos, tap **Select**, choose them, and tap **Delete**.",
      // (Batch 264: Scout's story of the trip, in two sentences, as Scout's own tool says it, plan batch-264-notes.md 2.9)
      "**Scout's story of your trip**, at the top of Notes, tells each finished day from the plan, your notes and your photos, and today is told once it is over. Telling four days takes about seven minutes, and the bar at the bottom of the story reads it shorter or longer, with more choices under **More**.",
      ...paragraphs("notes").slice(2),
    ].join("\n\n"),
  };
  // (the phrase card is for the country you're in: its section is "Phrases", and the button has no 日)
  const phrases = sheet.find((s) => s.id === "phrases")!.body.replace("Tap **日 Phrases** at the right end", "Tap **Phrases** at the right end")
    // (the button's own words; Batch 157)
    .replace("**Edit** on the card", "**Edit/Reorder** on the card")
    // (Batch 159: "Check, please" is on her Guide's Japanese card and on none of a plan trip's; "How much?" is on each)
    .replace('"Excuse me" and "Check, please"', '"Excuse me" and "How much?"')
    // (Batch 209, a fresh look: Help named neither the languages at the card's top nor Add)
    .replace("\n\n**Edit/Reorder** on the card", "\n\nThe card opens in the language of the country you're in. Tap another language at its top to change it. Tap **Add**, type what you want to say in English, and Wander finds it in the language that's open. **Add to the card** keeps it for everyone.\n\n**Edit/Reorder** on the card")
    // (Batch 207, Ken in Hanoi on a Khmer line no one could read aloud: Scout changes a line for everyone)
    + "\n\nIs a line hard to read aloud? Tell Scout, and it writes how to say it more clearly, on everyone's card.";
  const out = sheet.map((s) => (s.id === "phrases" ? { ...s, title: "Phrases", body: phrases } : bodies[s.id] ? { ...s, body: bodies[s.id] } : s));
  // (Batch 160, the learning walk: the card is signed "WanderMint" and nothing said what one is, or where it went)
  out.splice(out.findIndex((s) => s.id === "phrases") + 1, 0, {
    id: "wandermints",
    title: "WanderMints",
    body: `A WanderMint is a small card with something true about where you are. One may come up on Home each day, once you have been there a few seconds and are not scrolling or typing. Left alone, it leaves by itself and may come once more that day. **More?** opens a web page about it.

Every one so far is in **Settings → My WanderMints**. **A WanderMint each day**, just below it, turns them off or on.`,
  });
  return out;
};

/** The help page's sections: a sheet trip's as they have always been, a trip built from a plan with the plan's words */
/** `japan`: whether Japan is one of this person's own countries (lib/cityFor `goesToJapan`). A person who flies home
 *  before Japan reads no "In Japan there is Train" and no question about landing in Tokyo (Batch 157, Dec 8 2026). */
export const sectionsFor = (mine: boolean, meName: string, plan = false, sources: string[] = [], japan = true) => (plan ? planSections(mine, meName, sources, japan) : sheetSections(mine, meName));
