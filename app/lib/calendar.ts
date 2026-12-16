import { couple, events, wedding } from "~/data/wedding";

/**
 * The wedding as one calendar entry, shared by the "Add to calendar" link
 * (AddToCalendar.tsx) and the calendar file (routes/calendar.ts). It is built
 * from the events in wedding.ts: an all-day entry spanning the wedding days,
 * with each day's venue in its notes. Days whose events are all optional are
 * listed in the notes but do not stretch the entry.
 */

/** Where the entry's notes send people back to. */
const SITE_URL = "https://rohitsophia.com";

type Day = { label: string; date: Date | null; note: string; optional: boolean };

/** One entry per day, in the order the events are listed. */
function weddingDays(): Day[] {
  const days = new Map<string, Day>();
  for (const event of events) {
    const existing = days.get(event.date);
    if (existing) {
      existing.optional &&= Boolean(event.optional);
      continue;
    }
    const time = Date.parse(`${event.date} UTC`);
    const hasVenue = event.venue && !/tbd|to be announced/i.test(event.venue);
    days.set(event.date, {
      label: `${event.day}, ${event.date.replace(/,\s*\d{4}$/, "")}`,
      date: Number.isNaN(time) ? null : new Date(time),
      note: hasVenue ? event.venue! : event.name,
      optional: Boolean(event.optional),
    });
  }
  return [...days.values()];
}

const DAY_MS = 86_400_000;
const stamp = (time: number) => new Date(time).toISOString().slice(0, 10).replaceAll("-", "");

function build() {
  const days = weddingDays();
  const main = days.filter((day) => !day.optional && day.date).map((day) => day.date!.getTime());
  // Without usable dates in the events, fall back to the headline date.
  const first = main.length ? Math.min(...main) : Date.parse(wedding.dateISO.slice(0, 10));
  const last = main.length ? Math.max(...main) : first;

  return {
    title: `${couple.combined}'s Wedding`,
    location: wedding.city,
    /** First day, as YYYYMMDD. */
    start: stamp(first),
    /** The morning after the last day (all-day entries end there), as YYYYMMDD. */
    end: stamp(last + DAY_MS),
    notes: [
      ...days.map((day) => `${day.label}: ${day.note}${day.optional ? " (optional)" : ""}`),
      "",
      `Details and RSVP: ${SITE_URL}`,
    ].join("\n"),
    url: SITE_URL,
  };
}

export const weddingEntry = build();

/** Opens Google Calendar with the entry filled in, ready to save. */
export const googleCalendarUrl = `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE",
  text: weddingEntry.title,
  dates: `${weddingEntry.start}/${weddingEntry.end}`,
  location: weddingEntry.location,
  details: weddingEntry.notes,
})}`;
