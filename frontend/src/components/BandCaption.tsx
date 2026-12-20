/**
 * A city photo's caption, in two lines at most, cut only between whole words of the place (lib/bandCaption; Batch 232r).
 * The words are tried in a copy of the caption that nobody sees, placed where the caption is, with its width and its
 * letters; measured again when the band's width changes. The caption itself only ever holds the words that fit.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { captionWords } from "../lib/bandCaption";

export default function BandCaption({ place, credit, className, style }: { place: string | null; credit: string | null; className: string; style?: CSSProperties }) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [words, setWords] = useState(() => captionWords(place, credit, () => true));
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const fit = () => {
      const probe = el.cloneNode(false) as HTMLParagraphElement;
      probe.removeAttribute("data-band-caption");
      probe.setAttribute("aria-hidden", "true");
      probe.style.visibility = "hidden";
      box.appendChild(probe);
      try {
        probe.textContent = "A";
        const one = probe.getBoundingClientRect().height;
        const line = parseFloat(getComputedStyle(probe).lineHeight) || one;
        const fits = (t: string) => { probe.textContent = t; return probe.getBoundingClientRect().height <= one + line + 0.5; };
        setWords(captionWords(place, credit, fits));
      } finally { probe.remove(); }
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    const stop = () => watch.disconnect();
    return stop;
  }, [place, credit]);
  return <p ref={ref} className={className} style={style} data-band-caption>{words}</p>;
}
