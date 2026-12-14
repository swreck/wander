// The kinds of paper a vault holds and what each field is called on screen — Profile and Scout's "Show my passport"
// (components/VaultPaper.tsx) say the same words.

export const DOC_TYPES = [
  { value: "passport", label: "Passport", icon: "\u{1F6C2}", fields: ["nameAsOnPassport", "number", "country", "birthDate", "birthPlace", "issued", "issuedBy", "expiry"] },
  { value: "visa", label: "Visa", icon: "\u{1F4CB}", fields: ["country", "visaType", "number", "expiry", "status"] },
  { value: "frequent_flyer", label: "Frequent Flyer", icon: "✈️", fields: ["airline", "program", "number"] },
  { value: "insurance", label: "Travel Insurance", icon: "\u{1F6E1}️", fields: ["provider", "policyNumber", "emergencyPhone"] },
  { value: "ticket", label: "Ticket / Booking", icon: "\u{1F3AB}", fields: ["carrier", "referenceNumber", "route", "date"] },
  { value: "custom", label: "Other", icon: "\u{1F4CE}", fields: ["label", "value"] },
] as const;

/** Fields typed and shown as a day */
export const DATE_FIELDS = ["expiry", "date", "issued", "birthDate"];

// (Ken, Dec 13 2026, on a passport showing number, country and expiry: "I'm not sure this is sufficient information for
// an international border… I'd add at least issue date, issue location, and ideally, a picture of the main page")
export const FIELD_LABELS: Record<string, string> = {
  birthDate: "Date of birth",
  birthPlace: "Place of birth",
  issued: "Issue date",
  issuedBy: "Issued by (authority or place)",
  number: "Number",
  country: "Country",
  expiry: "Expiry date",
  nameAsOnPassport: "Name (as printed)",
  visaType: "Visa type",
  status: "Status",
  airline: "Airline",
  program: "Program",
  provider: "Provider",
  policyNumber: "Policy number",
  emergencyPhone: "Emergency phone",
  carrier: "Carrier",
  referenceNumber: "Reference number",
  route: "Route",
  date: "Date",
  label: "Label",
  value: "Value",
};

// ── One document, one line (Batch 198) ─────────────────────────
// Ken (Dec 13 2026), on his own Profile: "It starts clean, but it seems to get quite messy and wordy in my version. I
// want you to always focus on the use case of when one needs documents and make sure that what is visible is clear and
// convenient (ie, obvious UI and few keystrokes) when needed". A ticket Scout kept printed every field and a paragraph
// of notes. In sight now: what the paper is, the one fact a desk or counter asks for, and Copy. The rest waits behind More.

/** The fact a desk or counter asks for, by kind of paper */
export const DESK_FIELD: Record<string, string> = {
  passport: "number", visa: "number", frequent_flyer: "number", insurance: "policyNumber", ticket: "referenceNumber", custom: "value",
};

const MORE_LABELS: Record<string, string> = { passenger: "Passenger", passengerName: "Passenger", issueDate: "Issue date" };
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What a field is called on screen. One Scout kept under its own name ("bookingReference") reads as words. */
export function fieldLabel(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  if (MORE_LABELS[key]) return MORE_LABELS[key];
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A day reads as a day: "December 14, 2026" */
export function fieldWords(key: string, value: unknown): string {
  const s = (typeof value === "string" || typeof value === "number" ? String(value) : value == null ? "" : JSON.stringify(value)).trim();
  if ((DATE_FIELDS.includes(key) || /date$/i.test(key)) && ISO_DAY.test(s)) {
    return new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  return s;
}

export interface DocFact { key: string; label: string; value: string }
export interface DocLine { title: string; fact: DocFact | null; rest: DocFact[] }

/** A kept document as its line: the title, the fact in sight, and each other fact once, for More. */
export function docLine(doc: { type: string; label?: string | null; data?: Record<string, unknown> | null }): DocLine {
  const kind = DOC_TYPES.find((t) => t.value === doc.type);
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(doc.data || {})) { const s = fieldWords(k, v); if (s) data[k] = s; }
  const used = new Set<string>();
  const take = (...keys: string[]) => keys.filter((k) => data[k]).map((k) => { used.add(k); return data[k]; }).join(", ");
  const label = (doc.label || "").trim();
  // (an "Other" entry is named by what the person typed, so an edit to its label shows; the rest by their own label)
  let title = doc.type === "custom" ? take("label") || label
    : label || (doc.type === "ticket" ? take("carrier", "route")
      : doc.type === "passport" ? take("nameAsOnPassport")
      : doc.type === "visa" ? take("country", "visaType")
      : doc.type === "frequent_flyer" ? take("airline", "program")
      : doc.type === "insurance" ? take("provider") : "");
  if (!title) title = kind?.label || "Document";
  const fields = (kind?.fields as readonly string[] | undefined) || [];
  const order = [...fields, ...Object.keys(data).filter((k) => !fields.includes(k) && k !== "notes"), "notes"].filter((k) => data[k] && !used.has(k));
  const desk = DESK_FIELD[doc.type];
  const deskKey = desk && data[desk] && !used.has(desk) ? desk : order.find((k) => k !== "notes") || order[0];
  const asFact = (k: string): DocFact => ({ key: k, label: doc.type === "custom" && k === "value" ? "" : fieldLabel(k), value: data[k] });
  return { title, fact: deskKey ? asFact(deskKey) : null, rest: order.filter((k) => k !== deskKey).map(asFact) };
}
