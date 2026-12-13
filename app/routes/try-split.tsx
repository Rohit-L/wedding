import { useEffect, useState } from "react";
import { data } from "react-router";

import type { Route } from "./+types/try-split";

import { Closing } from "~/components/Closing";
import { DressCode } from "~/components/DressCode";
import { Faq } from "~/components/Faq";
import { Hero } from "~/components/Hero";
import { OurStory } from "~/components/OurStory";
import { PhotoBand } from "~/components/PhotoBand";
import { Registry } from "~/components/Registry";
import { Rsvp } from "~/components/Rsvp";
import { Schedule } from "~/components/Schedule";
import { SiteNav } from "~/components/SiteNav";
import { Travel } from "~/components/Travel";
import { requireGuestForPage } from "~/lib/auth.server";

// Everything that makes this layout what it is.
import "./try-layouts.css";

/*
 * A LAYOUT BEING TRIED, at /try/split, to compare with the home page. It is
 * not linked from anywhere, and the home page is untouched.
 *
 * "Split screen": on a wide screen, between the opening photo and the closing
 * one, a photo holds the left half of the screen and changes with each
 * section, while the sections themselves scroll in the right half. On a
 * phone or a narrow window there is no room for two halves, and the page is
 * the home page as it is. The layout is all in try-layouts.css; the sections
 * are the home page's own, so anything changed there shows here too.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export function meta() {
  return [{ title: "Split screen (a layout being tried)" }];
}

/** The four photographs from the shoot and the venues, and where each one's
 *  subject sits (so a tall half-screen crop keeps it). */
const PHOTOS = {
  villa: { src: "/images/villa_pizzo.jpeg", position: "50% 50%" },
  terrace: { src: "/images/terrace_steps.webp", position: "58% 50%" },
  castello: { src: "/images/castello%20durini.webp", position: "50% 50%" },
  street: { src: "/images/landing.webp", position: "49% 50%" },
} as const;
type Photo = keyof typeof PHOTOS;

/** Which photo stands beside each section: the Friday venue beside the
 *  events, the couple dressed up beside the dress code, the Saturday venue
 *  beside the travel details, and so on. No two neighbours share one. */
const BESIDE: Record<string, Photo> = {
  events: "villa",
  "dress-code": "terrace",
  logistics: "castello",
  rsvp: "street",
  registry: "villa",
  "our-story": "terrace",
  faq: "castello",
};

/** The left half: every photo stacked in one frame, the current section's on
 *  top, and one fading into the next as the sections go by. */
function SidePhotos() {
  const [photo, setPhoto] = useState<Photo>("villa");
  useEffect(() => {
    const update = () => {
      // The section crossing a line two fifths of the way down the screen.
      const line = window.innerHeight * 0.4;
      let current: string | undefined;
      for (const section of document.querySelectorAll(".try-split-text > [id]")) {
        if (section.getBoundingClientRect().top > line) break;
        current = section.id;
      }
      if (current && BESIDE[current]) setPhoto(BESIDE[current]);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <aside aria-hidden className="try-split-photos">
      {(Object.keys(PHOTOS) as Photo[]).map((name) => (
        <img
          key={name}
          src={PHOTOS[name].src}
          alt=""
          // Not fetched on a phone, where this half isn't shown.
          loading="lazy"
          decoding="async"
          className={name === photo ? "is-on" : undefined}
          style={{ objectPosition: PHOTOS[name].position }}
        />
      ))}
    </aside>
  );
}

export default function TrySplit({ loaderData }: Route.ComponentProps) {
  const { showRegistry } = loaderData;
  return (
    <div className="try-split">
      <SiteNav showRegistry={showRegistry} home />
      <main id="main">
        <Hero />
        <div className="try-split-body">
          <SidePhotos />
          <div className="try-split-text">
            <Schedule />
            <DressCode />
            <Travel />
            <Rsvp light={!showRegistry} />
            {/* Phones only: on a wide screen the left half carries the photos. */}
            <PhotoBand
              src="/images/terrace_steps.webp"
              alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
              position="58% center"
            />
            {showRegistry && <Registry />}
            <OurStory refined />
            <Faq />
          </div>
        </div>
        <Closing />
      </main>
    </div>
  );
}
