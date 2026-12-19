import type { ReactNode } from "react";

import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";
import { hotels, venues } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";

import { Shell } from "./Shell";

/** Quiet underlined link used under each hotel and venue. */
const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/**
 * One part of the section: its name in script on the left, what there is to
 * say about it on the right, and anything wider (the row of hotels) under
 * both. The name and the words are revealed as soon as their first line is
 * on screen (eager), so the two arrive together.
 */
function Part({
  title,
  words,
  side,
  children,
}: {
  title: string;
  words?: string;
  /** Shown on the right in place of words. */
  side?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="n2-part">
      <div className="n2-pair">
        <FadeIn eager className="reveal-kids">
          <h3 className="n2-part-name">{title}</h3>
        </FadeIn>
        {words && (
          <FadeIn eager className="reveal-kids">
            <RiseLines
              text={words}
              className="n2-words"
            />
          </FadeIn>
        )}
        {side}
      </div>
      {children}
    </div>
  );
}

/**
 * Logistics, on the burgundy: getting there, where to stay (the hotels side
 * by side under the words) and where we celebrate, one under another with a
 * rule between.
 */
export function Logistics() {
  return (
    <Shell id="logistics" title="Logistics" className={BURGUNDY_PANEL}>
      <Part
        title="Travel"
        words="Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como."
      />

      <Part
        title="Stay"
        words="The wedding party and family will be staying at Hotel Como and The Padel Resort. We suggest booking accommodations in the vicinity of these hotels, as shuttle service will be provided back to them at the end of each wedding day. We've included some nearby hotels for your convenience."
      >
        <FadeIn>
          <ul className="reveal-kids n2-row">
            {hotels.map((hotel) => (
              <li key={hotel.name}>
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
              </li>
            ))}
          </ul>
        </FadeIn>
      </Part>

      <Part
        title="Celebrate"
        side={
          <FadeIn eager>
            <ul className="reveal-kids n2-row n2-row-two n2-row-flush">
              {venues.map((venue) => (
                <li key={venue.name}>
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
                </li>
              ))}
            </ul>
          </FadeIn>
        }
      />
    </Shell>
  );
}
