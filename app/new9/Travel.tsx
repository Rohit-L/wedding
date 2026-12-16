/*
 * Part of /new9: the home page's Logistics section as it stood at commit a91de86 (14
 * December 2026), kept so that version can be set beside the home page as it
 * is now. Only what has changed on the home page since is copied here; the
 * rest of /new9 is the home page's own parts (app/new9/Page.tsx).
 */

import type { ReactNode } from "react";
import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";
import { Section } from "./Section";

/** Quiet underlined link used under each hotel and venue. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/** One stop on the journey: a script heading with a short line beneath it,
 *  which arrives a line at a time when it is plain text (RiseLines.tsx). */
function Step({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <FadeIn>
      <div className="mx-auto max-w-2xl text-center">
        <h3 className="font-heroInitial text-4xl">{title}</h3>
        {typeof children === "string" ? (
          <RiseLines text={children} className="mt-3 font-description font-light text-muted" />
        ) : (
          children && (
            <p className="mt-3 font-description font-light text-muted">
              {children}
            </p>
          )
        )}
      </div>
    </FadeIn>
  );
}

/** Thin vertical line joining one step to the next; it grows downwards as it
 *  scrolls into view (`.grow-line` in app.css). */
function Connector() {
  return (
    <FadeIn className="reveal-line">
      <div aria-hidden className="grow-line mx-auto my-8 h-8 w-px bg-ink/50" />
    </FadeIn>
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
      <Step title="Travel">
        Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como.
      </Step>

      <Connector />

      <Step title="Stay">
        The wedding party and family will be staying at Hotel Como and The Padel
        Resort. We suggest booking accommodations in the vicinity of these
        hotels, as shuttle service will be provided back to them at the end of
        each wedding day. We've included some nearby hotels for your convenience.
      </Step>
      <div className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-12">
        {hotels.map((hotel, i) => (
          <FadeIn
            key={hotel.name}
            delay={i * 80}
            className="w-full md:w-[calc((100%-2rem)/2)]"
          >
            <div className="flex h-full flex-col items-center text-center">
              <h3 className="font-display text-3xl">{hotel.name}</h3>
              <p className="mt-2 font-description font-light text-muted">
                {hotel.address}
              </p>
              <p className="mt-4 font-description font-light">
                <a
                  href={hotel.website}
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                >
                  Website
                </a>
                <span aria-hidden className="mx-3 text-muted">
                  ·
                </span>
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
            </div>
          </FadeIn>
        ))}
      </div>

      <Connector />

      <Step title="Celebrate" />
      <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-8">
        {venues.map((venue, i) => (
          <FadeIn key={venue.name} delay={i * 80}>
            <div className="flex h-full flex-col items-center text-center">
              <p className="eyebrow">{venue.day}</p>
              <h3 className="mt-3 font-display text-3xl">{venue.name}</h3>
              <p className="mt-4 font-description font-light">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                >
                  Get Directions
                </a>
              </p>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
