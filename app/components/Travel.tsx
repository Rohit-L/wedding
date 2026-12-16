import type { ReactNode } from "react";
import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
import { Section } from "./Section";

/** Quiet underlined link used beside each hotel and venue. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/**
 * One part of the section, laid out as a day is in Events (Schedule.tsx) and
 * as /new lays out its travel and stay: its name in script on the left, what
 * there is to say about it on the right (stacked on phones). The name and the
 * words beside it start on the same line and are revealed as soon as that
 * line is on screen (eager), so the two arrive together.
 */
function Part({ title, children }: { title: string; children?: string }) {
  return (
    <div className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline lg:gap-x-20">
      <FadeIn eager className="reveal-kids">
        <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-none md:text-7xl">
          {title}
        </h3>
      </FadeIn>
      {/* The paragraph, arriving a line at a time after the name. */}
      {children && (
        <FadeIn eager className="reveal-kids">
          <RiseLines
            text={children}
            className="body-text max-w-[56ch] font-description font-light text-muted"
          />
        </FadeIn>
      )}
    </div>
  );
}

/**
 * One hotel or venue, the width of the section: its name on the left, its
 * links on the right (under it on phones). It floats in as it is reached,
 * and the rule above it (and below the last) arrives with it.
 */
function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <FadeIn className="border-t border-hairline/40 py-7 last:border-b">
      <div
        className={`grid items-baseline gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto] ${className}`}
      >
        {children}
      </div>
    </FadeIn>
  );
}

export function Travel() {
  return (
    <Section
      id="logistics"
      title="Logistics"
      // Castello Durini photo behind a dark wash so the light text stays
      // legible and the section stays neutral. The wash is graded: dark at
      // the top, where the photo is pale haze, lighter over the fields, and
      // dark again from the middle down, where the hotels and venues are
      // listed over the castle's roofs and courtyard.
      className="relative isolate selection:bg-[rgb(238_231_231)] selection:text-black text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] before:absolute before:inset-0 before:-z-20 before:bg-cover before:bg-center before:bg-[url('/images/castello%20durini.webp')] before:content-[''] after:absolute after:inset-0 after:-z-10 after:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.66),rgb(0_0_0/0.56)_28%,rgb(0_0_0/0.66)_52%,rgb(0_0_0/0.62))] after:content-['']"
    >
      <div className="mx-auto max-w-5xl space-y-24 md:space-y-32">
        <Part title="Travel">
          Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como.
        </Part>

        <div>
          <Part title="Stay">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We suggest booking accommodations in the vicinity of these hotels, as shuttle service will be provided back to them at the end of each wedding day. We've included some nearby hotels for your convenience.
          </Part>
          <div className="mt-14">
            {hotels.map((hotel) => (
              <Row key={hotel.name}>
                <div>
                  <h4 className="item-title">{hotel.name}</h4>
                  <p className="body-text mt-1 font-description font-light text-muted">{hotel.address}</p>
                </div>
                <p className="eyebrow flex gap-7">
                  <a href={hotel.website} target="_blank" rel="noreferrer" className={LINK}>
                    Website
                  </a>
                  <a
                    href={
                      hotel.mapsUrl ??
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.mapsQuery)}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className={LINK}
                  >
                    Map
                  </a>
                </p>
              </Row>
            ))}
          </div>
        </div>

        <div>
          <Part title="Celebrate" />
          <div className="mt-14">
            {venues.map((venue) => (
              // The link sits level with the venue's name, not with the day
              // above it (where a browser doesn't know `last baseline`, it
              // stays level with the day).
              <Row key={venue.name} className="md:[align-items:last_baseline]">
                <div>
                  <p className="eyebrow">{venue.day}</p>
                  <h4 className="item-title mt-2">{venue.name}</h4>
                </div>
                <p className="eyebrow">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={LINK}
                  >
                    Get Directions
                  </a>
                </p>
              </Row>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
