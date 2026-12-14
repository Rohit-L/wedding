import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  venues,
  type WeddingEvent,
} from "~/data/wedding";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "./FadeIn";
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
      title="Events"
      intro="We can't wait to see you in Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come. We kindly ask you to refrain from wearing white (or colors like white) and red to wedding events. When in doubt, dress to impress!"
    >
      <div className="mx-auto max-w-5xl space-y-24 md:space-y-32">
        {groups.map((group) => {
          const first = group.items[0];
          const note = dressCodeNotes[first.dressCode];
          const shopping = dressCodeShopping[first.dressCode];
          const venue = venues.find((v) => v.name === first.venue);
          return (
            <div
              key={`${group.heading}-${group.sub}`}
              className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-20"
            >
                {/* Left, top: the day's name and date. */}
                <FadeIn className="reveal-kids md:col-start-1 md:row-start-1">
                  <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-none md:text-6xl">
                    {group.heading}
                  </h3>
                  <p className="mt-5 font-display text-base font-medium uppercase tracking-[0.18em] text-muted">
                    {group.sub}
                  </p>
                </FadeIn>

                {/* Left, below: place and attire. Shares a row with the schedule so their headers line up. */}
                <FadeIn className="reveal-kids md:sticky md:top-24 md:col-start-1 md:row-start-2 md:self-start">
                  {first.venue && (
                    <div>
                      <p className="eyebrow">Location</p>
                      <p className="mt-2 font-display text-xl">{first.venue}</p>
                      {venue && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="eyebrow mt-3 inline-block underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
                        >
                          Get Directions
                        </a>
                      )}
                    </div>
                  )}

                  <div className="mt-8">
                    <p className="eyebrow">Attire</p>
                    <p className="mt-2 font-display text-xl">{first.dressCode}</p>
                  </div>
                  {note && (
                    <p className="mt-3 max-w-[42ch] font-description font-light text-muted">
                      {keepTogether(note)}
                    </p>
                  )}
                  {shopping && (
                    <div className="mt-5 max-w-[42ch]">
                      <p className="font-description font-light text-muted">{shopping.intro}</p>
                      {shopping.groups.map((g) => (
                        <p key={g.heading} className="mt-2 font-description font-light text-muted">
                          <span className="eyebrow mr-2">{g.heading}</span>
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

                {/* Right: the running order, each event floating in as it is reached. */}
                <div className="mt-2 md:col-start-2 md:row-start-2 md:mt-0">
                  <FadeIn>
                    <p className="eyebrow">Schedule</p>
                  </FadeIn>
                  <div className="mt-4 divide-y divide-hairline">
                  {group.items.map((event) => (
                    <FadeIn key={event.id} className="py-5 first:pt-0 last:pb-0">
                      <h4 className="font-display text-xl font-bold">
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
                    </FadeIn>
                  ))}
                  </div>
                </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
