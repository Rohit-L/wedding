import { useEffect } from "react";

/** A section counts as the one being read once its top has come this far up
 * the screen (a fraction of the screen's height, measured from the top). A
 * menu link brings a section's top to just under the menu bar, well above
 * this, so the section it goes to is always the one named. */
const READING_LINE = 0.4;

/** The page must have been still this long before the address is touched, so
 * a flick or a glide through several sections names only where it ends. */
const STILL_MS = 200;

/**
 * Keeps the `#section` in the address in step with the section on screen as
 * the guest scrolls the home page: `/#rsvp` while the RSVP is being read, and
 * no `#` at all at the top. A copied link or a bookmark then opens where the
 * guest was.
 *
 * The address is changed in place. Nothing is added to the browser's history
 * (Back still leaves the page in one step), the page doesn't move, and the
 * router isn't told, so nothing reloads or scrolls in response.
 */
export function useSectionInAddress() {
  useEffect(() => {
    const sections = () =>
      Array.from(document.querySelectorAll<HTMLElement>("main > [id]"));

    /** The `#section` for where the page is now ("" at the top). */
    const hashNow = () => {
      const all = sections();
      const page = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= page.scrollHeight - 2;
      const line = window.innerHeight * READING_LINE;
      // The last section whose top has passed the line. A stretch of page
      // without a name of its own (the photo band) belongs to the one before.
      let current: HTMLElement | undefined;
      for (const section of all) {
        if (section.getBoundingClientRect().top > line) break;
        current = section;
      }
      if (atEnd) current = all[all.length - 1] ?? current;
      return current && current !== all[0] ? `#${current.id}` : "";
    };

    const update = () => {
      const hash = hashNow();
      if (hash === window.location.hash) return;
      try {
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname + window.location.search + hash,
        );
      } catch {
        // Safari refuses more than a hundred of these in half a minute; the
        // address simply catches up the next time the page comes to rest.
      }
    };

    let timer = 0;
    const whenStill = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, STILL_MS);
    };
    window.addEventListener("scroll", whenStill, { passive: true });

    // A reload or Back/Forward puts the page back where it was, which may not
    // be the section the address still names: bring the address into line
    // once the page has had a moment to settle. A fresh visit is left alone:
    // there the address says where the guest asked to go.
    const arrival = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (arrival && arrival.type !== "navigate") {
      timer = window.setTimeout(update, 1200);
    }

    return () => {
      window.removeEventListener("scroll", whenStill);
      window.clearTimeout(timer);
    };
  }, []);
}
