import type { ReactNode } from "react";
import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
import { Section } from "./Section";

/** Quiet underlined link used beside each hotel and venue, over the photograph. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";
/** The same on cream, as the link under a day's place in Events. */
const LINK_PLAIN =
  "underline decoration-hairline underline-offset-4 transition-colors hover:text-accent";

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
        <h3 className="-mx-4 -my-3 px-4 py-3 script-title">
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
function Row({
  children,
  className = "",
  rule,
}: {
  children: ReactNode;
  className?: string;
  /** The colour of the rule above the row (and below the last). */
  rule: string;
}) {
  return (
    <FadeIn className={`border-t py-6 last:border-b ${rule}`}>
      <div
        className={`grid items-baseline gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto] ${className}`}
      >
        {children}
      </div>
    </FadeIn>
  );
}

/**
 * The photograph behind the section, and the light colours that go over it:
 * Castello Durini behind a dark wash, so the light text stays legible and the
 * section stays neutral. The wash is graded: dark at the top, where the photo
 * is pale haze, lighter over the fields, and dark again from the middle down,
 * where the hotels and venues are listed over the castle's roofs and
 * courtyard.
 */
const OVER_PHOTO =
  "relative isolate selection:bg-[rgb(238_231_231)] selection:text-black text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] before:absolute before:inset-0 before:-z-20 before:bg-cover before:bg-center before:bg-[url('/images/castello%20durini.webp')] before:content-[''] after:absolute after:inset-0 after:-z-10 after:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.66),rgb(0_0_0/0.56)_28%,rgb(0_0_0/0.66)_52%,rgb(0_0_0/0.62))] after:content-['']";

/**
 * `plain` sets the section on the page's own cream, in ink, as the other
 * sections that inform are (Events, FAQ), without the photograph behind it.
 */
export function Travel({ plain = false }: { plain?: boolean }) {
  // Over the photograph the rules are faint and light; on cream they are the
  // page's own, as between a day's events.
  const rule = plain ? "border-hairline" : "border-hairline/40";
  const link = plain ? LINK_PLAIN : LINK;
  return (
    <Section
      id="logistics"
      title="Logistics"
      className={plain ? "" : OVER_PHOTO}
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
              <Row key={hotel.name} rule={rule}>
                <div>
                  <h4 className="item-title">{hotel.name}</h4>
                  <p className="body-text mt-2 font-description font-light text-muted">{hotel.address}</p>
                </div>
                <p className="eyebrow flex gap-7">
                  <a href={hotel.website} target="_blank" rel="noreferrer" className={link}>
                    Website
                  </a>
                  <a
                    href={
                      hotel.mapsUrl ??
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.mapsQuery)}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className={link}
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
              <Row key={venue.name} rule={rule} className="md:[align-items:last_baseline]">
                <div>
                  <p className="eyebrow">{venue.day}</p>
                  <h4 className="item-title mt-2">{venue.name}</h4>
                </div>
                <p className="eyebrow">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={link}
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
