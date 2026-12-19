import type { ReactNode } from "react";

import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";
import { hotels, venues } from "~/data/wedding";

import { Shell } from "./Shell";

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
            className="body-text mt-6 font-description font-light text-muted"
          />
        )}
      </FadeIn>
      {children}
    </div>
  );
}

/**
 * Logistics, as on the home page: the Castello Durini photograph behind
 * light words, getting there and where we celebrate on the left, where to
 * stay on the right, one fine rule between (one under another on a phone).
 * The wash over the photograph is a little deeper than the home page's, so
 * the larger words read cleanly over the castle's roofs.
 */
export function Logistics() {
  return (
    <Shell
      id="logistics"
      title="Logistics"
      className="relative isolate selection:bg-[rgb(238_231_231)] selection:text-black text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] before:absolute before:inset-0 before:-z-20 before:bg-cover before:bg-center before:bg-[url('/images/castello%20durini.webp')] before:content-[''] after:absolute after:inset-0 after:-z-10 after:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.74),rgb(0_0_0/0.7)_30%,rgb(0_0_0/0.74)_60%,rgb(0_0_0/0.72))] after:content-['']"
    >
      <div className="n3-logi">
        <Part
          title="Travel"
          words="Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como."
          className="n3-logi-travel"
        />

        <Part
          title="Stay"
          words="The wedding party and family will be staying at Hotel Como and The Padel Resort. We suggest booking accommodations in the vicinity of these hotels, as shuttle service will be provided back to them at the end of each wedding day. We've included some nearby hotels for your convenience."
          className="n3-logi-stay"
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

        <Part title="Celebrate" className="n3-logi-celebrate">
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
    </Shell>
  );
}
