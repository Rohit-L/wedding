import { Closing } from "~/components/Closing";
import { Hero } from "~/components/Hero";
import { OurStoryScroll } from "~/components/OurStoryScroll";
import { PhotoBand } from "~/components/PhotoBand";
import { SiteNav } from "~/components/SiteNav";
import { useSectionInAddress } from "~/lib/sectionInAddress";

import { Events } from "./Events";
import { Faq } from "./Faq";
import { Logistics } from "./Logistics";
import { Registry } from "./Registry";
import { Rsvp } from "./Rsvp";
import { Shell } from "./Shell";

import "./new2.css";

/*
 * /new2: the home page's words, colours, typefaces and motion, laid out
 * another way (new2.css says how). The opening, the RSVP form, Our Story,
 * the photo band, the closing and the menu are the home page's own; Events,
 * Logistics, the Registry and the FAQ are laid out afresh here, and every
 * part sits in this page's own shell (Shell.tsx).
 *
 * What is where it was not: the photographs of Villa Pizzo and Castello
 * Durini are shown across the page above their days (so Logistics is on the
 * burgundy, not over the castle), and the photo band comes between Logistics
 * and the RSVP.
 */
export function Page({ showRegistry }: { showRegistry: boolean }) {
  useSectionInAddress();
  return (
    <>
      <SiteNav showRegistry={showRegistry} home="/new2" />
      <main id="main" className="n2">
        <Hero />
        <Events />
        <Logistics />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          // The couple are small and right of centre: keep them in the crop
          // on narrow screens.
          position="58% center"
        />
        {/* With the Registry after it, the RSVP is on the page's own colour. */}
        <Rsvp light={showRegistry} />
        {showRegistry && <Registry />}
        <OurStoryScroll Shell={Shell} />
        <Faq />
        <Closing />
      </main>
    </>
  );
}
