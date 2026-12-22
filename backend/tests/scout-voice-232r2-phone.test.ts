/**
 * Batch 232r PART TWO, Q11 (finding 28), Scout's panel alone. Met (Ken, walking): opening Scout from the mic raised the
 * keyboard; the mic was one of three same-size grey buttons; after the mic stopped the buttons dropped about 30 points.
 * Fixed means: (a) opened from the mic, already listening, the box is not focused, so no keyboard; (b) with nothing typed
 * the mic is the one button that stands out (Scout's dark colour), red while it listens as before; (c) with no keyboard
 * raised by the mic, nothing under the thumb moves when listening stops. Ken's ruling stands: tap to start, tap to stop,
 * words wait in the box; nothing sends or is read aloud by itself. Only his iPhone confirms (a) and (c).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const chat = fs.readFileSync(`${SRC}/components/ChatBubble.tsx`, "utf-8");
const open = chat.match(/function openPanel\([\s\S]*?\n  \}\n/)?.[0] || "";

describe("Scout by voice, one hand", () => {
  it("(a) the bar's mic opens the panel listening, inside the tap, with no focus in the box", () => {
    expect(chat).toMatch(/aria-label="Talk to Scout"/);
    expect(chat).toMatch(/onClick=\{\(\) => \{ openPanel\("listen"\); toggleVoice\(\); \}\}/);
    // (Batch 241 A1: a question waiting in the box, "draft", opens as "type" does)
    const listen = open.slice(open.indexOf('if (how === "listen")'), open.indexOf('if (how === "type" || how === "draft")'));
    expect(listen).toMatch(/flushSync\(\(\) => \{ setSize\("half"\); setOpen\(true\); \}\);/);
    expect(listen).not.toMatch(/focus\(/);
  });
  it("(b) with nothing typed the mic wears Scout's dark colour; red while listening; grey once words wait", () => {
    const mic = chat.slice(chat.indexOf("data-scout-mic"), chat.indexOf("aria-label={listening ? \"Stop listening\" : \"Voice input\"}"));
    expect(mic).toMatch(/listening\s+\? "bg-red-500 text-white animate-pulse"\s+: !input\.trim\(\) && !files\.length\s+\? "bg-\[#514636\] text-\[#faf8f5\]"\s+: "bg-\[#f0ebe3\]/);
  });
  it("Ken's ruling stands: the words wait in the box, nothing sends by itself", () => {
    expect(chat).toMatch(/Tap to start, tap to stop, as the iPhone keyboard's mic: everything heard stays in the box/);
    const onEnd = chat.slice(chat.indexOf("onEnd: () => {"), chat.indexOf("onError:"));
    expect(onEnd).not.toMatch(/sendMessage|speak|speechSynthesis/);
  });
});
