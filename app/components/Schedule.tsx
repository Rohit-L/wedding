import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  venues,
  type WeddingEvent,
} from "~/data/wedding";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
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

  return (
    <Section
      id="events"
      className="[&_.rise-lines]:text-[1.0625rem] [&_.rise-lines]:leading-[1.8]"
      title="Events"
      intro="We can't wait to see you in Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come."
      note="We kindly ask you to refrain from wearing white (or colors like white) and red to wedding events. When in doubt, dress to impress!"
    >
      <div className="mx-auto max-w-5xl space-y-24 md:space-y-32">
        {groups.map((group) => {
          const first = group.items[0];
          const note = dressCodeNotes[first.dressCode];
          const shopping = dressCodeShopping[first.dressCode];
          const venue = venues.find((v) => v.name === first.venue);
          return (
            // On a phone the day reads name, place, schedule, attire. From md
            // up the place and the attire sit in the left column and the
            // schedule beside them; the last row takes up the slack, so the
            // place and the attire stay together when the schedule is longer.
            <div
              key={`${group.heading}-${group.sub}`}
              className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:grid-rows-[auto_auto_1fr] lg:gap-x-20"
            >
              {/* Left, top: the day's name, then its date. */}
              <FadeIn className="reveal-kids md:col-start-1 md:row-start-1">
                <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-none md:text-7xl">
                  {group.heading}
                </h3>
                <p className="mt-5 font-display text-base font-medium uppercase tracking-[0.18em] text-muted">
                  {group.sub}
                </p>
              </FadeIn>

              {/* Left: the place. It and the schedule's heading start on the
                  same line and are revealed as soon as that line is on screen
                  (eager), so the two arrive together. */}
              {first.venue && (
                <FadeIn eager className="reveal-kids md:col-start-1 md:row-start-2">
                  <p className="eyebrow">Location</p>
                  <p className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.25rem)] font-normal leading-[1.15]">{first.venue}</p>
                  {venue && (
                    <p className="mt-3">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="eyebrow inline-block underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
                      >
                        Get Directions
                      </a>
                    </p>
                  )}
                </FadeIn>
              )}

              {/* Right: the running order, each event floating in as it is reached. */}
              <div className="mt-2 md:col-start-2 md:row-span-2 md:row-start-2 md:mt-0">
                <FadeIn eager className="reveal-kids">
                  <p className="eyebrow">Schedule</p>
                </FadeIn>
                <div className="mt-4 divide-y divide-hairline">
                  {group.items.map((event) => (
                    <FadeIn key={event.id} className="py-5 first:pt-0 last:pb-0">
                      <h4 className="font-display text-[clamp(1.6rem,2.6vw,2.25rem)] font-normal leading-[1.15]">
                        {event.name}
                        {event.optional && (
                          <span className="ml-2 whitespace-nowrap align-middle font-description text-xs font-medium uppercase tracking-[0.14em] text-muted">
                            · Optional
                          </span>
                        )}
                      </h4>
                      {event.description && (
                        <p className="mt-2 font-description text-[1.0625rem] leading-[1.8] font-light text-muted">
                          {keepTogether(event.description)}
                        </p>
                      )}
                    </FadeIn>
                  ))}
                </div>
              </div>

              {/* Left, below the place: what to wear, and where to find it. */}
              <FadeIn className="reveal-kids md:col-start-1 md:row-start-3 md:self-start">
                <p className="eyebrow">Attire</p>
                <p className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.25rem)] font-normal leading-[1.15]">{first.dressCode}</p>
                {/* The note arrives a line at a time; the links wait for its last line. */}
                {note && (
                  <RiseLines
                    text={note}
                    className="mt-3 max-w-[42ch] font-description font-light text-muted"
                  />
                )}
                {shopping && (
                  <div className="after-lines mt-5 max-w-[42ch] space-y-1.5">
                    {shopping.groups.map((g) => (
                      <p key={g.heading} className="font-description text-[1.0625rem] leading-[1.8] font-light text-muted">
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
            </div>
          );
        })}
      </div>
    </Section>
  );
}
