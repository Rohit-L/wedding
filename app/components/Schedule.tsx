import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  venues,
  type WeddingEvent,
} from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
import { keepTogether } from "~/lib/typography";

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

/**
 * Events, on the page's two columns: the day (its name in script, its
 * date), its place and what to wear on the left, the day's events on the
 * right with a rule between them. A fine rule separates one day from the
 * next. On a phone, or a tablet held upright, a day reads name, place,
 * attire, events.
 */
export function Schedule() {
  const groups = groupByDay(events);

  return (
    <Section
      id="events"
      title="Events"
      intro="We can't wait to see you in Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come."
      note="We kindly ask you to refrain from wearing white (or colors like white) and red to wedding events. When in doubt, dress to impress!"
    >
      {groups.map((group) => {
        const first = group.items[0];
        const note = dressCodeNotes[first.dressCode];
        const shopping = dressCodeShopping[first.dressCode];
        const venue = venues.find((v) => v.name === first.venue);
        return (
          <div key={`${group.heading}-${group.sub}`} className="two-cols schedule-day">
            {/* Left, top: the day's name, then its date. */}
            <FadeIn className="reveal-kids schedule-name">
              <h3 className="-mx-4 -my-3 px-4 py-3 script-title">{group.heading}</h3>
              <p className="mt-5 font-display text-base font-medium uppercase tracking-[0.18em] text-muted">
                {group.sub}
              </p>
            </FadeIn>

            {/* Left: the place. It and the list's first line start level and
                are revealed as soon as that line is on screen (eager), so
                the two arrive together. */}
            {first.venue && (
              <FadeIn eager className="reveal-kids schedule-place">
                <p className="eyebrow">Location</p>
                <p className="item-title mt-2">{first.venue}</p>
                {venue && (
                  <p className="eyebrow mt-3">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
                    >
                      Get Directions
                    </a>
                  </p>
                )}
              </FadeIn>
            )}

            {/* Left, below the place: what to wear, and where to find it. */}
            <FadeIn className="reveal-kids schedule-attire">
              <p className="eyebrow">Attire</p>
              <p className="item-title mt-2">{first.dressCode}</p>
              {/* The note arrives a line at a time; the links wait for its last line. */}
              {note && (
                <RiseLines
                  text={note}
                  className="body-text mt-2 max-w-[44ch] font-description font-light text-muted"
                />
              )}
              {shopping && (
                <div className="after-lines mt-5 space-y-1.5">
                  {shopping.groups.map((g) => (
                    <p key={g.heading} className="body-text font-description font-light text-muted">
                      <span className="eyebrow mr-3">Where to {g.heading.toLowerCase()}</span>
                      {g.links.map((link, n) => (
                        <span key={link.url}>
                          {n > 0 && ", "}
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
                          >
                            {link.name}
                          </a>
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              )}
            </FadeIn>

            {/* Right: the events, a rule between them, each floating in as it
                is reached. */}
            <div className="schedule-list">
              <FadeIn eager className="reveal-kids">
                <p className="eyebrow">Schedule</p>
              </FadeIn>
              <div className="ruled-rows mt-2">
                {group.items.map((event) => (
                  <FadeIn key={event.id}>
                    <h4 className="item-title">
                      {event.name}
                      {event.optional && (
                        <span className="ml-2 whitespace-nowrap align-middle font-description text-xs font-medium uppercase tracking-[0.14em] text-muted">
                          · Optional
                        </span>
                      )}
                    </h4>
                    {event.description && (
                      <p className="body-text mt-2 font-description font-light text-muted">
                        {keepTogether(event.description)}
                      </p>
                    )}
                  </FadeIn>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </Section>
  );
}
