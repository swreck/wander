/**
 * The iPhone's share glyph (Batch 252, Dec 2026): a square open at its top with an arrow rising out of it, the button every
 * iPhone app uses to send a photo or save it. Ken (Dec 26 2026): "Ensure I can review the set of saved photos in UI like
 * Apple iPhone photo list, with standard "send" button". One drawing, used on the Photos select bar's "Send or save", at
 * the viewer's top right, and inside the line said after a collage is saved. Always beside words or inside a button that
 * carries the name "Send or save", so the drawing itself is hidden from screen readers. Its line stays 1.9 px at any size.
 */
export default function SendGlyph({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden focusable="false" className={className} data-send-glyph>
      <path vectorEffect="non-scaling-stroke" d="M8.6 9H7.2A2.2 2.2 0 0 0 5 11.2v8.6A2.2 2.2 0 0 0 7.2 22h9.6a2.2 2.2 0 0 0 2.2-2.2v-8.6A2.2 2.2 0 0 0 16.8 9h-1.4" />
      <path vectorEffect="non-scaling-stroke" d="M12 14.5V2.6" />
      <path vectorEffect="non-scaling-stroke" d="M8.2 6.3 12 2.5l3.8 3.8" />
    </svg>
  );
}
