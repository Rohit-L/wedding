/**
 * What the closing screen says under its sign-off (Closing.tsx), by the
 * calendar: the days left before the wedding, a word for the days themselves,
 * and thanks once it is over.
 *
 * Days are counted on the guest's own calendar, date to date, so the number
 * changes at their midnight and the first wedding day reads "Today" from its
 * morning on.
 */
export type ClosingLine = {
  text: string;
  /** The wedding is over: nothing left to save to a calendar. */
  over: boolean;
};

const DAY_MS = 86_400_000;

/** A YYYYMMDD stamp (as calendar.ts gives them) as a count of days. */
const dayOf = (stamp: string) =>
  Date.UTC(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)) - 1, Number(stamp.slice(6, 8))) /
  DAY_MS;

/**
 * @param now      The moment to speak for; its local date is what counts.
 * @param firstDay The first wedding day, as YYYYMMDD.
 * @param dayAfter The morning after the last wedding day, as YYYYMMDD.
 */
export function closingLine(now: Date, firstDay: string, dayAfter: string): ClosingLine {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
  const toGo = dayOf(firstDay) - today;
  if (toGo > 1) return { text: `${toGo} days to go`, over: false };
  if (toGo === 1) return { text: "Tomorrow", over: false };
  if (today < dayOf(dayAfter)) return { text: "Today", over: false };
  return { text: "Thank you for celebrating with us", over: true };
}
