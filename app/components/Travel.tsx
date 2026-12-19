import type { ReactNode } from "react";
import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
import { Section } from "./Section";

/** Quiet underlined link used under each hotel and venue. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/**
 * One part of the section: its name in script, what there is to say about
 * it under that, then its hotels or venues. The name and the words are
 * revealed as soon as their first line is on screen (eager), so the two
 * arrive together; the words come a line at a time.
 */
function Part({
  title,
  words,
  children,
  className = "",
}: {
  title: string;
  words?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <FadeIn eager className="reveal-kids">
        <h3 className="-mx-4 -my-3 px-4 py-3 script-title">{title}</h3>
        {words && (
          <RiseLines
            text={words}
            className="body-text mt-6 max-w-[48ch] font-description font-light text-muted"
          />
        )}
      </FadeIn>
      {children}
    </div>
  );
}

/**
 * Two columns: getting there and where we celebrate on the left, where to
 * stay on the right, with one fine rule between them. Each hotel and venue
 * has its links under its name, and floats in as it is reached. On a phone
 * the parts come one under another (Travel, Stay, Celebrate), with a rule
 * between them.
 */
export function Travel() {
  return (
    <Section
      id="logistics"
      title="Logistics"
      // Castello Durini photo behind a dark wash so the light text stays
      // legible and the section stays neutral. The wash is graded: darkest
      // at the top, where the photo is pale haze, a little lighter over the
      // fields, and darker again from the middle down, where the hotels and
      // venues are listed over the castle's roofs and the trees.
      className="relative isolate selection:bg-[rgb(238_231_231)] selection:text-black text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] before:absolute before:inset-0 before:-z-20 before:bg-cover before:bg-center before:bg-[url('/images/castello%20durini.webp')] before:content-[''] after:absolute after:inset-0 after:-z-10 after:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.68),rgb(0_0_0/0.6)_30%,rgb(0_0_0/0.66)_60%,rgb(0_0_0/0.64))] after:content-['']"
    >
      <div className="grid gap-y-14 md:grid-cols-2 md:gap-x-0 md:gap-y-20">
        <Part
          title="Travel"
          words="Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como."
          className="md:col-start-1 md:row-start-1 md:pr-14 lg:pr-20"
        />

        <Part
          title="Stay"
          words="The wedding party and family will be staying at Hotel Como and The Padel Resort. We suggest booking accommodations in the vicinity of these hotels, as shuttle service will be provided back to them at the end of each wedding day. We've included some nearby hotels for your convenience."
          className="border-t border-hairline/40 pt-14 md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-t-0 md:pl-14 md:pt-0 lg:pl-20"
        >
          <div className="mt-10 space-y-9">
            {hotels.map((hotel) => (
              <FadeIn key={hotel.name}>
                <h4 className="item-title">{hotel.name}</h4>
                <p className="body-text mt-2 font-description font-light text-muted">{hotel.address}</p>
                <p className="eyebrow mt-3 flex gap-7">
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
              </FadeIn>
            ))}
          </div>
        </Part>

        <Part
          title="Celebrate"
          className="border-t border-hairline/40 pt-14 md:col-start-1 md:row-start-2 md:border-t-0 md:pr-14 md:pt-0 lg:pr-20"
        >
          <div className="mt-8 space-y-9">
            {venues.map((venue) => (
              <FadeIn key={venue.name}>
                <p className="eyebrow">{venue.day}</p>
                <h4 className="item-title mt-2">{venue.name}</h4>
                <p className="eyebrow mt-3">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={LINK}
                  >
                    Get Directions
                  </a>
                </p>
              </FadeIn>
            ))}
          </div>
        </Part>
      </div>
    </Section>
  );
}
