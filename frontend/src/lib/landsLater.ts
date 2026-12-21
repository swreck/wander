/**
 * A payment for today, with no one named, leaves out each person whose plan has them landing later than now (Batch
 * 239, the lead's ruling, Dec 21 2026; the server's services/landsLater.ts decides who, and Budget's ledger carries
 * them as `landsLater`). One line says so with the landing time, and one tap counts them.
 */
export type Landing = { name: string; time: string; at: string };

/** Who a new payment is for by default: everyone on the trip that day, less those still in the air when it is today */
export function forByDefault(there: string[], landsLater: Landing[] | undefined, day: string, today: string): { names: string[]; late: Landing[] } {
  const late = day === today ? (landsLater || []).filter((l) => there.includes(l.name)) : [];
  const names = there.filter((n) => !late.some((l) => l.name === n));
  return names.length ? { names, late } : { names: there, late: [] };
}

/** "Rae lands at 11:05 PM, so isn't counted." (the server's landingWords, word for word) */
export function landingLine(late: Landing[]): string {
  if (!late.length) return "";
  if (late.length === 1) return `${late[0].name} lands at ${late[0].at}, so isn't counted.`;
  const names = late.map((l) => l.name);
  const said = `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${said} land later today (${late.map((l) => `${l.name} at ${l.at}`).join(", ")}), so aren't counted.`;
}

/** The one tap that counts them: "Count Rae too" */
export const countThemWords = (late: Landing[]) => `Count ${late.length === 1 ? late[0].name : late.map((l) => l.name).join(" and ")} too`;
