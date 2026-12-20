/**
 * A city photo's caption: the place and the photographer, on a row of its own under the band's words, small and to the
 * right (the lead's ruling, Batch 232r round two). It is never laid over other words: over the photo it lay on "TODAY ·
 * MONDAY, DEC 21" on Home and on the forecast line on the day page. A long caption wraps at whole words onto more lines;
 * nothing is cut and no ellipsis is added. The row holds one line's height from the first frame, with no words until the
 * photo is drawn, so a usual caption arriving moves nothing.
 */
export default function BandCaption({ place, credit }: { place: string | null | undefined; credit: string | null | undefined }) {
  const words = [place, credit].map((s) => (s || "").trim()).filter(Boolean).join(" · ");
  return (
    <p data-band-caption className="ml-auto mt-1 max-w-[85%] min-h-[14px] text-right text-[10px] leading-[14px] text-white [overflow-wrap:normal] pointer-events-none">
      {words}
    </p>
  );
}
