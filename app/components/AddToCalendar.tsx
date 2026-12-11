import { useEffect, useState } from "react";

import { googleCalendarUrl } from "~/lib/calendar";

/**
 * The "Add to calendar" link. It opens Google Calendar with the wedding
 * filled in, ready to save. On an iPhone or iPad it opens the phone's own
 * "Add to Calendar" sheet instead (routes/calendar.ts), which needs no
 * Google sign-in. Which one is only known in the browser, so the page is
 * first drawn with the Google link.
 */
export function AddToCalendar({ className }: { className?: string }) {
  const [applePhone, setApplePhone] = useState(false);
  useEffect(() => {
    setApplePhone(
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        // An iPad that says it is a Mac.
        (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
    );
  }, []);

  return applePhone ? (
    <a href="/wedding.ics" className={className}>
      Add to calendar
    </a>
  ) : (
    <a href={googleCalendarUrl} target="_blank" rel="noreferrer" className={className}>
      Add to calendar
    </a>
  );
}
