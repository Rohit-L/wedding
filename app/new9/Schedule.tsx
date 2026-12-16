/*
 * Part of /new9: the home page's Events section as it stood at commit 9db92e8 (the
 * morning of 14 December 2026), kept so that version can be set beside the
 * home page as it is now. Only what has changed on the home page since is
 * copied here; the rest of /new9 is the home page's own parts
 * (app/new9/Page.tsx).
 */

import { useEffect, useRef } from "react";

import { events, type WeddingEvent } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "~/components/FadeIn";
import { Section } from "./Section";

/** Group events by day, preserving their order in the data file. */
function groupByDay(list: WeddingEvent[]) {
  const groups: { heading: string; sub: string; items: WeddingEvent[] }[] = [];
  for (const event of list) {
    const last = groups[groups.length - 1];
    if (last && last.heading === event.day && last.sub === event.date) {
      last.items.push(event);
    } else {
      groups.push({ heading: event.day, sub: event.date, items: [event] });
    }
  }
  return groups;
}

export function Schedule() {
  const groups = groupByDay(events);

  // Each day unfolds with the page: the rule down its left is drawn as far
  // as a line near the foot of the screen, and each event appears
  // as the rule reaches it (`[data-scroll-draw]` in app.css). Nothing is
  // undrawn on the way back up. Without this (no JS, or less motion asked
  // for) the rule draws and the events arrive when the day comes into view.
  const days = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = days.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lists = [...root.querySelectorAll<HTMLElement>(".draw-line")];
    const drawn = lists.map(() => 0);
    for (const list of lists) list.dataset.scrollDraw = "";

    // The events still to arrive. Once every rule is drawn and every event
    // has arrived there is nothing left to do, and the page is no longer
    // followed.
    const waiting = lists.map((list) => [...list.children]);
    const stop = () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
    function update() {
      const tip = window.innerHeight * 0.9;
      // Every position is read before anything is changed, so the page is
      // laid out once per scroll and not once per day.
      const rects = lists.map((list) => list.getBoundingClientRect());
      const reached = waiting.map((items) =>
        items.filter((item) => item.getBoundingClientRect().top < tip),
      );
      lists.forEach((list, i) => {
        const rect = rects[i];
        if (!rect.height) return;
        const now = Math.min(1, Math.max(0, (tip - rect.top) / rect.height));
        if (now > drawn[i]) {
          drawn[i] = now;
          list.style.setProperty("--draw", now.toFixed(4));
        }
        for (const item of reached[i]) item.classList.add("is-reached");
        waiting[i] = waiting[i].filter((item) => !reached[i].includes(item));
      });
      if (drawn.every((d) => d >= 1) && waiting.every((items) => !items.length)) stop();
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return stop;
  }, []);

  return (
    <Section
      id="events"
      title="Events"
      intro="We can't wait to see you in Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come."
      className={BURGUNDY_PANEL}
    >
      <div ref={days} className="grid gap-14 md:grid-cols-3 md:gap-8 lg:gap-10">
        {groups.map((group, i) => (
          <FadeIn key={`${group.heading}-${group.sub}`} delay={i * 120}>
            <div>
              <h3 className="font-heroInitial text-3xl">
                {group.heading}
                {/* The date stays whole: it goes to the next line as one piece. */}
                <span className="ml-2 whitespace-nowrap font-display text-base text-muted">· {group.sub}</span>
              </h3>
              {/* Venue and attire are uniform within a day, shown once. */}
              {group.items[0].venue && (
                <p className="mt-2 text-muted">{group.items[0].venue}</p>
              )}
              <p className="mt-2 font-description text-xs font-medium uppercase tracking-[0.14em] text-ink">
                Attire · {group.items[0].dressCode}
              </p>

              {/* The rule down the left is drawn and the events follow one by
                  one, in step with the page (see above; `.draw-line`,
                  `.reveal-kids` in app.css). */}
              <ol className="draw-line reveal-kids mt-8 space-y-8 pl-8">
                {group.items.map((event) => (
                  <li key={event.id}>
                    <h4 className="font-display text-xl">
                      {event.name}
                      {event.optional && (
                        <span className="ml-2 whitespace-nowrap align-middle font-description text-xs font-medium uppercase tracking-[0.14em] text-muted">
                          · Optional
                        </span>
                      )}
                    </h4>
                    {event.description && (
                      <p className="mt-2 font-description font-light text-muted">
                        {keepTogether(event.description)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
