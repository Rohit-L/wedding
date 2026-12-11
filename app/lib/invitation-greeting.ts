/**
 * The greeting line of a household's invitation email, from the names listed
 * on the Invites tab for one email address:
 *
 *   Sophia Zheng, Rohit L        → "Dear Sophia and Rohit,"
 *   Priya, Dev, Anika            → "Dear Priya, Dev, and Anika,"
 *   Sam Lee (on their own)       → "Dear Sam,"
 *
 * First names are used. If two people on the same invitation share a first
 * name, those two are written out in full so they can be told apart.
 */
export function invitationGreeting(fullNames: string[]): string {
  const names = fullNames.map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean);
  if (names.length === 0) return "Dear Guest,";

  const first = (n: string) => n.split(" ")[0];
  const counts = new Map<string, number>();
  for (const n of names) {
    const key = first(n).toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const shown = names.map((n) => ((counts.get(first(n).toLowerCase()) ?? 0) > 1 ? n : first(n)));

  const list =
    shown.length === 1
      ? shown[0]
      : shown.length === 2
        ? `${shown[0]} and ${shown[1]}`
        : `${shown.slice(0, -1).join(", ")}, and ${shown[shown.length - 1]}`;
  return `Dear ${list},`;
}
