/**
 * The plan's own word beside a hotel's name, for a stay it holds as tentative (Ken, Dec 3 2026: "put tentative next to
 * the name"). The name itself stays clean: it is what Maps, the photo and "About this place" look the hotel up by.
 */
export function TentativeTag() {
  // (the hidden ", " is for a screen reader, which would run the name and "Tentative" together)
  return (
    <span data-tentative="1" className="inline-block align-middle ml-1.5 px-1.5 py-px rounded-full border border-[#e2c48f] bg-[#fdf6e7] text-[11px] font-normal not-italic leading-snug text-[#7a4d12]">
      <span className="sr-only">, </span>Tentative
    </span>
  );
}
