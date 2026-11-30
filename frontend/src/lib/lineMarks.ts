export const KIND_MARK: Record<string, string> = {
  // (the plane in colour, as Home's map and the plan page show it: a flat black glyph sat oddly among the others)
  flight: "✈️", train: "🚄", travel: "🚐", meeting: "📍", tour: "🧭", meal: "🍽", checkin: "🛎", checkout: "🧳",
  // Her notes get a plain mark — a pencil read as "tap to edit" and did nothing (round 6)
  deadline: "⏰", plan: "•", note: "•",
};
/** A travel line that is a flight wears the plane, not the van (S3d: Backroads' "Flight to Hué" and its "Hanoi → Hué"
 *  leg, "A morning flight, about 1 hour") */
export const markOf = (i: { kind: string; title: string; detail?: string | null }) =>
  // The tour's own "Backroads …" plan line wears the compass, as the tour does (Nov 30 2026: Home's card showed it with a dot)
  (i.kind === "plan" || i.kind === "note") && /^Backroads\b/i.test(i.title)
    ? KIND_MARK.tour
    : i.kind === "travel" && (/^flight\b/i.test(i.title) || (/ → /.test(i.title) && /\bflight\b/i.test(i.detail || "")))
      ? KIND_MARK.flight : KIND_MARK[i.kind] || "•";
