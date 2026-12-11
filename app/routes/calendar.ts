import type { Route } from "./+types/calendar";

import { requireGuest } from "~/lib/auth.server";
import { weddingEntry } from "~/lib/calendar";

/**
 * `/wedding.ics`: the wedding as a calendar file (lib/calendar.ts), which an
 * iPhone or iPad opens straight in its "Add to Calendar" sheet. Everywhere
 * else the "Add to calendar" link opens Google Calendar instead
 * (AddToCalendar.tsx). Signed-in guests only, like the rest of the site.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuest(request);

  return new Response(buildFile(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // Shown, not saved: an iPhone then offers "Add to Calendar" directly.
      "Content-Disposition": 'inline; filename="Sophia-and-Rohit-Wedding.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}

function buildFile() {
  const entry = weddingEntry;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sophia and Rohit//Wedding//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // The same id every time, so adding it twice updates the one entry.
    `UID:wedding-${entry.start}@${new URL(entry.url).hostname}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${entry.start}`,
    `DTEND;VALUE=DATE:${entry.end}`,
    `SUMMARY:${escapeText(entry.title)}`,
    `LOCATION:${escapeText(entry.location)}`,
    `DESCRIPTION:${escapeText(entry.notes)}`,
    `URL:${entry.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Escapes text for a calendar field (RFC 5545 §3.3.11). */
function escapeText(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/([,;])/g, "\\$1")
    .replace(/\r?\n/g, "\\n");
}

/** Folds a line to at most 75 bytes, continuation lines starting with a space
 *  (RFC 5545 §3.1). */
function fold(line: string) {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out.push(current);
      current = " ";
      size = 1;
    }
    current += char;
    size += bytes;
  }
  out.push(current);
  return out.join("\r\n");
}
