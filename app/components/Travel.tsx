import type { ReactNode } from "react";
import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
import { Section } from "./Section";

/** Quiet underlined link used under each hotel and venue. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/** A heading on the left with its paragraph beside it (stacked on phones). */
function Intro({
  title,
  children,
  className = "",
}: {
  title: string;
  children: string;
  className?: string;
}) {
  return (
    <FadeIn className={className}>
      <div className="text-center">
        <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-none md:text-6xl">{title}</h3>
        <RiseLines text={children} className="mx-auto mt-6 max-w-[56ch] font-description font-light text-muted" />
      </div>
    </FadeIn>
  );
}

/** One hotel or venue: its name on the left, its links on the right, between hairlines. */
function Row({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <li className="border-t border-hairline/40 last:border-b">
      <FadeIn delay={delay}>
        <div className="grid items-baseline gap-x-8 gap-y-3 py-7 md:grid-cols-[minmax(0,1fr)_auto]">
          {children}
        </div>
      </FadeIn>
    </li>
  );
}

export function Travel() {
  return (
    <Section
      id="logistics"
      title="Logistics"
      // Castello Durini photo behind a dark wash so the light text stays
      // legible and the section stays neutral. The wash is graded: darkest at
      // the top, where the photo is pale haze, a little darker again behind
      // the hotels, and lightest at the foot, where the photo is dark trees.
      className="relative isolate selection:bg-[rgb(238_231_231)] selection:text-black text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] before:absolute before:inset-0 before:-z-20 before:bg-cover before:bg-center before:bg-[url('/images/castello%20durini.webp')] before:content-[''] after:absolute after:inset-0 after:-z-10 after:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.66),rgb(0_0_0/0.5)_26%,rgb(0_0_0/0.56)_55%,rgb(0_0_0/0.4))] after:content-['']"
    >
      <Intro title="Travel">
        Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como.
      </Intro>

      <Intro title="Stay" className="mt-24 md:mt-32">
        The wedding party and family will be staying at Hotel Como and The Padel
        Resort. We suggest booking accommodations in the vicinity of these
        hotels, as shuttle service will be provided back to them at the end of
        each wedding day. We've included some nearby hotels for your convenience.
      </Intro>
      <ul className="mt-14">
        {hotels.map((hotel, i) => (
          <Row key={hotel.name} delay={i * 80}>
            <div>
              <h4 className="font-display text-2xl md:text-3xl">{hotel.name}</h4>
              <p className="mt-1 font-description font-light text-muted">{hotel.address}</p>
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
      </ul>

      <div className="mt-24 text-center md:mt-32">
        <FadeIn>
          <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-none md:text-6xl">Celebrate</h3>
        </FadeIn>
      </div>
      <ul className="mt-14">
        {venues.map((venue, i) => (
          <Row key={venue.name} delay={i * 80}>
            <div>
              <p className="eyebrow">{venue.day}</p>
              <h4 className="mt-2 font-display text-2xl md:text-3xl">{venue.name}</h4>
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
      </ul>
    </Section>
  );
}
