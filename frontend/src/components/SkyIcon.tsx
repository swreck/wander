/**
 * The sky, drawn 12 pt for a calendar square (Ken, Dec 3 2026: "you are correct the icons needed more contrast"): an
 * emoji cloud is near white on the square's white pill, so each is drawn in grey, amber and blue that read on it.
 */
import type { Sky } from "../lib/calendarWeather";

const AMBER = "#e8a11c", GREY = "#7d848e";
const Cloud = ({ fill = GREY, dy = 0 }: { fill?: string; dy?: number }) => (
  <path transform={`translate(0 ${dy})`} d="M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.1 6.3 4.4 4.4 0 0 1 17 15H7z" fill={fill} />
);

// (the day's own forecast line draws it too, 18 pt, so a square and its day show one sky: Batch 169)
export default function SkyIcon({ sky, size = 12, className }: { sky: Sky; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={size === 12 ? { display: "inline-block", verticalAlign: "-2px" } : undefined} aria-hidden="true" data-sky={sky}>
      {sky === "sun" && (
        <>
          <circle cx="12" cy="12" r="5.2" fill={AMBER} />
          <g stroke="#d9911a" strokeWidth="2.2" strokeLinecap="round"><path d="M12 1.5v2.6M12 19.9v2.6M1.5 12h2.6M19.9 12h2.6M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" /></g>
        </>
      )}
      {sky === "part" && <><circle cx="8.5" cy="8" r="4.6" fill={AMBER} /><Cloud dy={5} /></>}
      {sky === "cloud" && <Cloud dy={3} />}
      {sky === "fog" && <g stroke={GREY} strokeWidth="2.4" strokeLinecap="round"><path d="M4 8h16M4 13h16M7 18h10" /></g>}
      {sky === "rain" && <><Cloud dy={-1} /><g stroke="#2f7fd0" strokeWidth="2.4" strokeLinecap="round"><path d="M8 17.5l-1.2 3.6M12.5 17.5l-1.2 3.6M17 17.5l-1.2 3.6" /></g></>}
      {sky === "snow" && <><Cloud dy={-1} /><g fill="#5aa7e0"><circle cx="7.5" cy="19.5" r="1.7" /><circle cx="12.3" cy="19.5" r="1.7" /><circle cx="17" cy="19.5" r="1.7" /></g></>}
      {sky === "storm" && <><Cloud fill="#5d636c" dy={-1} /><path d="M13 13.5l-4 5.2h3l-1.2 4.3 4.6-6h-3.1l1.5-3.5z" fill={AMBER} /></>}
    </svg>
  );
}
