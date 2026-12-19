import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  venues,
  type WeddingEvent,
} from "~/data/wedding";
import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";
import { keepTogether } from "~/lib/typography";

import { Head } from "./Shell";

/** The photograph of each place, shown across the page above its day. */
const PHOTOS: Record<string, { src: string; alt: string; position: string }> = {
  "Villa Pizzo": {
    src: "/images/villa_pizzo.jpeg",
    alt: "Villa Pizzo seen from the lake: a pale pink villa on the shore, under a wooded hillside",
    position: "50% 62%",
  },
  "Castello Durini": {
    src: "/images/castello%20durini.webp",
    alt: "Castello Durini seen from the air, among fields and woods in the evening light",
    position: "50% 70%",
  },
};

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
 * Events. Each day is a spread of its own: the photograph of its place
 * across the page (where there is one), the day's name and date on the left
 * with the place on the right, the day's events side by side in the order
 * they happen, each under its own rule, and what to wear under the place
 * (a day with one event has it and the attire side by side). On a phone it
 * reads photograph, day, place, events, attire.
 */
export function Events() {
  const groups = groupByDay(events);
  return (
    <section id="events" className="n2-section">
      <div className="n2-wrap">
        <Head
          title="Events"
          intro="We can't wait to see you in Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come."
          note="We kindly ask you to refrain from wearing white (or colors like white) and red to wedding events. When in doubt, dress to impress!"
        />
      </div>
      <div className="n2-days">
        {groups.map((group) => {
          const first = group.items[0];
          const note = dressCodeNotes[first.dressCode];
          const shopping = dressCodeShopping[first.dressCode];
          const venue = venues.find((v) => v.name === first.venue);
          const photo = first.venue ? PHOTOS[first.venue] : undefined;
          // What to wear, and where to find it.
          const attire = (
            <FadeIn className="reveal-kids">
              <p className="eyebrow">Attire</p>
              <p className="item-title mt-2">{first.dressCode}</p>
              {note && (
                <RiseLines
                  text={note}
                  className="body-text mt-3 max-w-[62ch] font-description font-light text-muted"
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
          );
          return (
            <article key={`${group.heading}-${group.sub}`} className="n2-day">
              {photo && (
                <figure className="n2-band">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: photo.position }}
                  />
                </figure>
              )}
              <div className="n2-wrap">
                <div className="n2-pair n2-day-head">
                  <FadeIn className="reveal-kids">
                    <h3 className="n2-day-name">{group.heading}</h3>
                    <p className="n2-date">{group.sub}</p>
                  </FadeIn>
                  {first.venue && (
                    <FadeIn className="reveal-kids">
                      <p className="eyebrow">Location</p>
                      <p className="n2-place mt-2">{first.venue}</p>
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
                </div>

                {group.items.length === 1 ? (
                  // A day with one event: the event on the left and what to
                  // wear on the right, each under its own rule.
                  <div className="n2-pair n2-solo">
                    <FadeIn className="reveal-kids">
                      <p className="eyebrow">{first.optional ? "Optional" : "Schedule"}</p>
                      <h4 className="item-title mt-2">{first.name}</h4>
                      {first.description && (
                        <p className="body-text mt-3 max-w-[48ch] font-description font-light text-muted">
                          {keepTogether(first.description)}
                        </p>
                      )}
                    </FadeIn>
                    {attire}
                  </div>
                ) : (
                  <>
                    {/* The events, left to right in the order they happen. */}
                    <FadeIn>
                      <ol className="reveal-kids n2-row">
                        {group.items.map((event) => (
                          <li key={event.id}>
                            <h4 className="item-title">
                              {event.name}
                              {event.optional && (
                                <span className="ml-2 whitespace-nowrap align-middle font-description text-xs font-medium uppercase tracking-[0.14em] text-muted">
                                  · Optional
                                </span>
                              )}
                            </h4>
                            {event.description && (
                              <p className="body-text mt-3 font-description font-light text-muted">
                                {keepTogether(event.description)}
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    </FadeIn>
                    {/* What to wear sits on the right, under the place. */}
                    <div className="n2-pair n2-attire">{attire}</div>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
