/**
 * THE PHRASE CARD'S ORDER, ON THE PHONE (Dec 2026; frontend/src/lib/phraseOrder.ts). A person's own order comes first;
 * a line they have not placed is after it, with or without a headline (an allergy to show a server). Ken (Dec 2 2026), of
 * a headline line that was first for everyone: "distracting… on the screens of the nine people who do not have the
 * allergy. It should be lower down on their list, but available". It is first only for a person whose saved order has it
 * first. Arranging one country's card never loses the order of another's.
 */
import { describe, it, expect } from "vitest";

const O = await import("../../frontend/src/lib/phraseOrder.ts");
const core = ["core:vietnam:Hello", "core:vietnam:Thank you", "core:vietnam:Yes"];
const rows = (extra: { key: string; headline?: string | null }[] = []) => [...core.map((key) => ({ key })), ...extra];

describe("one country's card, in the order a person sees it", () => {
  it("no line with a headline: their order first, anything new after, as it always was", () => {
    expect(O.cardOrder(rows(), [])).toEqual(core);
    expect(O.cardOrder(rows([{ key: "p:1" }]), ["core:vietnam:Yes", "core:vietnam:Hello"])).toEqual(["core:vietnam:Yes", "core:vietnam:Hello", "core:vietnam:Thank you", "p:1"]);
    // (a plain added line, new to them, is last)
    expect(O.cardOrder(rows([{ key: "p:1", headline: null }, { key: "p:2", headline: "" }]), [])).toEqual([...core, "p:1", "p:2"]);
  });
  it("a headline line they have not placed is with the other added lines, after the everyday phrases: never first", () => {
    expect(O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }]), [])).toEqual([...core, "p:a"]);
    expect(O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }]), ["core:vietnam:Yes", "core:vietnam:Hello"])).toEqual(["core:vietnam:Yes", "core:vietnam:Hello", "core:vietnam:Thank you", "p:a"]);
    // (two of them and a plain line: all three in the order they were added)
    expect(O.cardOrder(rows([{ key: "p:a", headline: "A" }, { key: "p:1" }, { key: "p:b", headline: "B" }]), [])).toEqual([...core, "p:a", "p:1", "p:b"]);
  });
  it("the person it is for: their saved order has it first, and it is first on their card alone", () => {
    const three = ["p:a", "p:kh", "p:ja"];
    expect(O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }]), three)).toEqual(["p:a", ...core]);
    // (a plain line someone adds later is after everything, and the allergy line stays first)
    expect(O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }, { key: "p:1" }]), three)).toEqual(["p:a", ...core, "p:1"]);
  });
  it("once they place it, it stays where they put it", () => {
    const mineOrder = ["core:vietnam:Hello", "p:a", "core:vietnam:Thank you", "core:vietnam:Yes"];
    expect(O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }]), mineOrder)).toEqual(mineOrder);
  });
  it("keys of lines that are gone, or on another country's card, are passed over; nothing is listed twice", () => {
    const out = O.cardOrder(rows([{ key: "p:a", headline: "NO SHELLFISH" }]), ["p:gone", "core:japan:Hello", "core:vietnam:Yes"]);
    expect(out).toEqual(["core:vietnam:Yes", "core:vietnam:Hello", "core:vietnam:Thank you", "p:a"]);
    expect(new Set(out).size).toBe(out.length);
    expect(O.cardOrder([], ["p:gone"])).toEqual([]);
  });
});

describe("what is saved when one country's card is arranged", () => {
  it("that card's new order, then what they placed on the other countries' cards, as they left it", () => {
    const mineOrder = ["core:japan:Excuse me", "core:japan:Hello", "core:vietnam:Hello", "p:ja"];
    const vietnamNow = ["core:vietnam:Yes", "p:a", "core:vietnam:Hello", "core:vietnam:Thank you"];
    expect(O.orderToSave(vietnamNow, mineOrder)).toEqual([...vietnamNow, "core:japan:Excuse me", "core:japan:Hello", "p:ja"]);
  });
  it("a card arranged for the first time, and a trip with one country: the card's order alone", () => {
    expect(O.orderToSave(core, [])).toEqual(core);
    expect(O.orderToSave(["core:vietnam:Yes", ...core.filter((k) => k !== "core:vietnam:Yes")], core)).toEqual(["core:vietnam:Yes", "core:vietnam:Hello", "core:vietnam:Thank you"]);
  });
  it("arranging the Vietnamese card, then the Japanese, then reading the Vietnamese: as it was left", () => {
    const vn = [...core.map((key) => ({ key })), { key: "p:a", headline: "NO SHELLFISH" }];
    const jp = [{ key: "core:japan:Hello" }, { key: "core:japan:Thank you" }, { key: "p:ja", headline: "甲殻類" }];
    // (the allergy line moved to third on the Vietnamese card)
    const left = ["core:vietnam:Hello", "core:vietnam:Thank you", "p:a", "core:vietnam:Yes"];
    let saved = O.orderToSave(left, []);
    // (then "Thank you" first on the Japanese card)
    saved = O.orderToSave(["core:japan:Thank you", "p:ja", "core:japan:Hello"], saved);
    expect(O.cardOrder(vn, saved)).toEqual(left);
    expect(O.cardOrder(jp, saved)).toEqual(["core:japan:Thank you", "p:ja", "core:japan:Hello"]);
  });
});

describe("which country's card holds an added line", () => {
  it("its own; a line with none is Japanese, as every line was", () => {
    expect(O.countryOfLine({ country: "vietnam" })).toBe("vietnam");
    expect(O.countryOfLine({ country: null })).toBe("japan");
    expect(O.countryOfLine({})).toBe("japan");
    expect(O.LANG_OF.cambodia).toBe("km");
    expect(O.LANG_OF.vietnam).toBe("vi");
    expect(O.LANG_OF.japan).toBe("ja");
  });
});

describe("a headline's title and its glance", () => {
  it("words before a first empty line are the card's title; the rest is the glance, its own line breaks kept", () => {
    expect(O.headlineParts("CARD NAME\n\nNO NUTS\nnot one")).toEqual({ title: "CARD NAME", glance: "NO NUTS\nnot one" });
    expect(O.headlineParts("CARD NAME\r\n \r\nNO NUTS")).toEqual({ title: "CARD NAME", glance: "NO NUTS" });
    expect(O.headlineParts("TWO LINE\nNAME\n\nNO NUTS\n\nthank you")).toEqual({ title: "TWO LINE\nNAME", glance: "NO NUTS\n\nthank you" });
  });
  it("no empty line: all of it is the glance, as a headline always was", () => {
    expect(O.headlineParts("NO NUTS")).toEqual({ title: null, glance: "NO NUTS" });
    expect(O.headlineParts("NO NUTS\nnot one")).toEqual({ title: null, glance: "NO NUTS\nnot one" });
  });
  it("nothing, or only a title: never an empty glance beside a title", () => {
    expect(O.headlineParts(null)).toEqual({ title: null, glance: "" });
    expect(O.headlineParts(undefined)).toEqual({ title: null, glance: "" });
    expect(O.headlineParts("  \n\n  ")).toEqual({ title: null, glance: "" });
    expect(O.headlineParts("CARD NAME\n\n")).toEqual({ title: null, glance: "CARD NAME" });
    expect(O.headlineParts("\n\nNO NUTS")).toEqual({ title: null, glance: "NO NUTS" });
  });
});

describe("a glance's row of pictures", () => {
  it("a first line with no letter and no number is the pictures, the \"no\" sign taken out; the rest is the words", () => {
    expect(O.glanceParts("🚫 🥜 🌰\nNO NUTS\nnot one")).toEqual({ pictures: ["🥜", "🌰"], words: "NO NUTS\nnot one" });
    expect(O.glanceParts("  🥜   🌰  \nNO NUTS")).toEqual({ pictures: ["🥜", "🌰"], words: "NO NUTS" });
    expect(O.glanceParts("⛔️ 🥜\nNO NUTS")).toEqual({ pictures: ["🥜"], words: "NO NUTS" });
  });
  it("a first line with words, in any writing, is no pictures row: the glance is drawn as it was", () => {
    expect(O.glanceParts("NO NUTS\n🥜 🌰")).toEqual({ pictures: [], words: "NO NUTS\n🥜 🌰" });
    expect(O.glanceParts("🥜 NO NUTS")).toEqual({ pictures: [], words: "🥜 NO NUTS" });
    expect(O.glanceParts("えび・かに")).toEqual({ pictures: [], words: "えび・かに" });
    expect(O.glanceParts("បង្គា · ក្ដាម")).toEqual({ pictures: [], words: "បង្គា · ក្ដាម" });
    expect(O.glanceParts("115")).toEqual({ pictures: [], words: "115" });
  });
  it("a card's Japanese: an item of a list and a run of katakana are whole; the pieces joined are the text", () => {
    const whole = (t: string) => O.wordPieces(t, "ja").filter(([, keep]) => keep).map(([p]) => p);
    expect(whole("（えび、かに、ロブスター、はまぐり）に触れた")).toEqual(["えび", "かに", "ロブスター", "はまぐり", "に触れた"]);
    expect(whole("だしやソースに、貝のエキスやオイスターソースは入っていますか？")).toEqual(["ソース", "エキス", "オイスターソース"]);
    for (const t of ["私には、食物アレルギーがあります。\nよろしくお願いします。", "", "えび", "a b  c\n\nd"]) {
      expect(O.wordPieces(t, "ja").map(([p]) => p).join("")).toBe(t);
    }
  });
  it("any other language is one piece, drawn as it always was", () => {
    expect(O.wordPieces("Tôi bị dị ứng thức ăn.", "vi")).toEqual([["Tôi bị dị ứng thức ăn.", false]]);
    expect(O.wordPieces("បង្គា · ក្ដាម", "km")).toEqual([["បង្គា · ក្ដាម", false]]);
  });
  it("the glance on one line, for the list: two lines of one list are joined by the list's dot, any other by a space", () => {
    // (the last food of one line and the first of the next stay two foods)
    expect(O.glanceLine("KHÔNG ĂN ĐƯỢC\nĐẬU PHỘNG · HẠT ĐIỀU\nHẠT DẺ · MÈ")).toBe("KHÔNG ĂN ĐƯỢC ĐẬU PHỘNG · HẠT ĐIỀU · HẠT DẺ · MÈ");
    expect(O.glanceLine("ピーナッツ・くるみ\nごま・そば\n食べられません")).toBe("ピーナッツ・くるみ・ごま・そば 食べられません");
    // (a list in one writing above a list in another: two lists, a space)
    expect(O.glanceLine("A · B\nあ・い")).toBe("A · B あ・い");
    expect(O.glanceLine("NO NUTS")).toBe("NO NUTS");
    expect(O.glanceLine("  NO NUTS  \n\n  not one \n")).toBe("NO NUTS not one");
    expect(O.glanceLine("")).toBe("");
  });
  it("in the list a line written all in capitals reads as its neighbours do: one capital, then small letters", () => {
    expect(O.rowCase("KHÔNG ĂN ĐƯỢC ĐẬU PHỘNG · HẠT ĐIỀU")).toBe("Không ăn được đậu phộng · hạt điều");
    expect(O.rowCase("NO NUTS")).toBe("No nuts");
    // (a line someone wrote with its own capitals keeps them)
    expect(O.rowCase("No nuts in Tokyo")).toBe("No nuts in Tokyo");
    // (writing with no capitals is untouched)
    expect(O.rowCase("ピーナッツ・くるみ 食べられません")).toBe("ピーナッツ・くるみ 食べられません");
    expect(O.rowCase("ខ្ញុំមិនអាចញ៉ាំ បង្គា · ក្ដាម")).toBe("ខ្ញុំមិនអាចញ៉ាំ បង្គា · ក្ដាម");
    expect(O.rowCase("")).toBe("");
  });
  it("nothing, or only a \"no\" sign: no pictures row", () => {
    expect(O.glanceParts("")).toEqual({ pictures: [], words: "" });
    expect(O.glanceParts("🚫\nNO NUTS")).toEqual({ pictures: [], words: "🚫\nNO NUTS" });
    expect(O.glanceParts("🥜 🌰")).toEqual({ pictures: ["🥜", "🌰"], words: "" });
  });
});
