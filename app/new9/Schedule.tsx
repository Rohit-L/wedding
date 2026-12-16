/*
 * Part of /new9: the home page's Events section as it stood at commit a91de86 (14
 * December 2026), kept so that version can be set beside the home page as it
 * is now. Only what has changed on the home page since is copied here; the
 * rest of /new9 is the home page's own parts (app/new9/Page.tsx).
 */

import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  type WeddingEvent,
} from "~/data/wedding";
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
          return (
            <div
              key={`${group.heading}-${group.sub}`}
              className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14 lg:gap-20"
            >
                {/* Left: the day's name, date and place, then what to wear. */}
                {/* (At that commit this block also carried `reveal-kids`, which did
                    nothing there. A rule added to app.css since would make
                    it stagger, so it is left off to keep the block arriving
                    as one piece, as it did.) */}
                <FadeIn className="md:sticky md:top-24 md:self-start">
                  <h3 className="font-heroInitial text-5xl leading-none md:text-6xl">
                    {group.heading}
                  </h3>
                  <p className="mt-5 font-display text-base font-medium uppercase tracking-[0.18em] text-muted">
                    {group.sub}
                    {first.venue && (
                      <>
                        <br />
                        {first.venue}
                      </>
                    )}
                  </p>

                  <p className="mt-4 font-display text-base font-medium uppercase tracking-[0.18em] text-ink">
                    Attire · {first.dressCode}
                  </p>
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
                <div className="divide-y divide-hairline md:mt-[5rem]">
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
          );
        })}
      </div>
    </Section>
  );
}
