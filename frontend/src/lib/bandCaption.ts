/**
 * A city photo's caption over its band (Batch 232r, the 2d notes: a caption read "I…"). It was one line: the place's
 * words shrank beside the photographer's credit, which never gives way (the credit is the photographer's due, and a
 * shrink of a tenth of a point once cost it its last letters: Nov 17 2026), so a place could be cut to one letter.
 * Now: never a cut inside a word. The caption takes two lines before anything is cut; then the place's last whole words
 * give way, marked "…"; the credit stays whole; a place with no whole word left goes, and its dot with it.
 * `fits` says whether words fit in the caption's two lines (components/BandCaption measures them on the screen).
 */
export function captionWords(place: string | null | undefined, credit: string | null | undefined, fits: (text: string) => boolean): string {
  const c = (credit || "").trim();
  const join = (p: string) => (p && c ? `${p} · ${c}` : p || c);
  const p = (place || "").trim();
  if (!p || fits(join(p))) return join(p);
  const words = p.split(/\s+/);
  for (let n = words.length - 1; n >= 1; n--) {
    // (the cut word's own comma or dot goes with it: "Deck,…" reads as a stumble)
    const t = join(`${words.slice(0, n).join(" ").replace(/[,;:.·–-]+$/, "")}…`);
    if (fits(t)) return t;
  }
  return c || `${words[0]}…`;
}
