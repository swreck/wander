// The kinds of paper a vault holds and what each field is called on screen — Profile and Scout's "Show my passport"
// (components/VaultPaper.tsx) say the same words.

export const DOC_TYPES = [
  { value: "passport", label: "Passport", icon: "\u{1F6C2}", fields: ["number", "country", "expiry", "nameAsOnPassport"] },
  { value: "visa", label: "Visa", icon: "\u{1F4CB}", fields: ["country", "visaType", "number", "expiry", "status"] },
  { value: "frequent_flyer", label: "Frequent Flyer", icon: "✈️", fields: ["airline", "program", "number"] },
  { value: "insurance", label: "Travel Insurance", icon: "\u{1F6E1}️", fields: ["provider", "policyNumber", "emergencyPhone"] },
  { value: "ticket", label: "Ticket / Booking", icon: "\u{1F3AB}", fields: ["carrier", "referenceNumber", "route", "date"] },
  { value: "custom", label: "Other", icon: "\u{1F4CE}", fields: ["label", "value"] },
] as const;

export const FIELD_LABELS: Record<string, string> = {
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
