/**
 * One version of Scout's story (Batch 267, plan trip-data/december-plan/batch-267-notes.md, section 2d): its paragraphs
 * and photos in the order Scout wrote them, in the long story's reading column (the same Para and Tiles), and a day's
 * small marker only where the version tells day by day. Every sentence shows: a version has no levels.
 */
import { useMemo } from "react";
import { Para, Tiles } from "./StretchView";
import type { StoryBlock, StoryPhoto } from "../../lib/tripSummaries";

type Group = { day: (StoryBlock & { type: "day" }) | null; items: StoryBlock[] };

export default function VersionView({ blocks, motion, onOpen }: { blocks: StoryBlock[]; motion: boolean; onOpen: (id: string) => void }) {
  const groups = useMemo(() => {
    const out: Group[] = [];
    for (const b of blocks) {
      if (b.type === "day") { out.push({ day: b, items: [] }); continue; }
      if (!out.length) out.push({ day: null, items: [] });
      out[out.length - 1].items.push(b);
    }
    return out;
  }, [blocks]);
  const photos = useMemo(() => {
    const m = new Map<string, StoryPhoto>();
    for (const b of blocks) if (b.type === "photos") for (const p of b.photos) m.set(p.id, p);
    return m;
  }, [blocks]);
  return (
    <div data-story-view data-version-view className="story-view mt-7">
      {groups.map((g, i) => (
        <section key={g.day ? g.day.date : `g${i}`} className={g.day ? "story-day" : ""} data-day={g.day ? g.day.date : undefined}>
          {g.day && <p className="story-marker">{g.day.heading}</p>}
          {g.items.map((b, k) => (b.type === "para"
            ? <Para key={k} sents={b.sents} len={5} bg motion={motion} />
            : b.type === "photos" ? <Tiles key={k} ids={b.photos.map((p) => p.id)} photos={photos} onOpen={onOpen} motion={motion} /> : null))}
        </section>
      ))}
    </div>
  );
}
