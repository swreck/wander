/**
 * A picture or PDF the person has copied, for anywhere a paper is added (Ken, Dec 13 2026: "there needs to be a paste
 * option for all documents because a classic way to get them is to take a picture, take a screenshot, copy the
 * screenshot, and paste it"). Called from a tap; an iPhone then shows its own small "Paste" bubble, which the person taps.
 */
export async function pastedFile(): Promise<File | { error: string }> {
  const clip = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
  if (!clip || typeof clip.read !== "function") return { error: "This browser can't paste a picture here. Save the screenshot to Photos, then choose it from Photo Library." };
  let items: ClipboardItems;
  try { items = await clip.read(); }
  catch { return { error: "Nothing was pasted. Tap Paste again, then tap the small Paste bubble the phone shows." }; }
  for (const it of items) {
    const type = it.types.find((t) => t.startsWith("image/")) || it.types.find((t) => t === "application/pdf");
    if (!type) continue;
    try {
      const blob = await it.getType(type);
      const end = type === "application/pdf" ? "pdf" : type === "image/jpeg" ? "jpg" : type.split("/")[1].replace(/[^a-z0-9]/gi, "") || "png";
      return new File([blob], `pasted.${end}`, { type });
    } catch { /* the next one */ }
  }
  return { error: "There's no picture copied on this phone. Copy the screenshot first, then tap Paste." };
}
