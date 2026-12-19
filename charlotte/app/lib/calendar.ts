import { couple, events, siteUrl, wedding, type WeddingEvent } from "~/data/wedding";

/**
 * The celebrations as one calendar entry, shared by the "Add to calendar" link
 * (AddToCalendar.tsx) and the calendar file (routes/calendar.ts). It is built
 * from the events in wedding.ts: an all-day entry spanning their days, with
 * each evening's time, name and place in its notes.
 */

/** Where the entry's notes send people back to. */
const SITE_URL = siteUrl;

const DAY_MS = 86_400_000;
const stamp = (time: number) => new Date(time).toISOString().slice(0, 10).replaceAll("-", "");

function build() {
  const days = events
    .map((event) => Date.parse(`${event.date} UTC`))
    .filter((time) => !Number.isNaN(time));
  // Without usable dates in the events, fall back to the headline date.
  const first = days.length ? Math.min(...days) : Date.parse(wedding.dateISO.slice(0, 10));
  const last = days.length ? Math.max(...days) : first;

  return {
    title: `${couple.combined}'s Wedding Celebrations`,
    location: wedding.city,
    /** First day, as YYYYMMDD. */
    start: stamp(first),
    /** The morning after the last day (all-day entries end there), as YYYYMMDD. */
    end: stamp(last + DAY_MS),
    notes: [
      ...events.flatMap((event) => [
        `${event.day}, ${event.date.replace(/,\s*\d{4}$/, "")}, ${event.time}`,
        event.name,
        `${event.venue}, ${event.address}`,
        "",
      ]),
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

const HOUR_MS = 3_600_000;
/** A moment as the calendar formats write it: 20270430T213000Z. */
const moment = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, "");

/**
 * One evening as a calendar entry of its own, at its own hours (the link in
 * each evening's panel on the home page). An evening with no end given is
 * three hours long; one with no start is not offered at all.
 */
export function eveningEntry(event: WeddingEvent) {
  const from = event.starts ? Date.parse(event.starts) : NaN;
  if (Number.isNaN(from)) return null;
  const to = event.ends ? Date.parse(event.ends) : NaN;
  return {
    id: event.id,
    title: `${couple.combined}: ${event.name}`,
    location: `${event.venue}, ${event.address}`,
    start: moment(from),
    end: moment(Number.isNaN(to) ? from + 3 * HOUR_MS : to),
    notes: [
      `${event.day}, ${event.date.replace(/,\s*\d{4}$/, "")}, ${event.time}`,
      `Attire: ${event.dressCode}`,
      "",
      ...event.schedule.map((item) => `${item.time}: ${item.what}`),
      "",
      `Details and RSVP: ${SITE_URL}`,
    ].join("\n"),
    url: SITE_URL,
  };
}

/** Opens Google Calendar with one evening filled in, ready to save. */
export function googleCalendarUrlFor(event: WeddingEvent) {
  const entry = eveningEntry(event);
  if (!entry) return null;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: entry.title,
    dates: `${entry.start}/${entry.end}`,
    location: entry.location,
    details: entry.notes,
  })}`;
}
