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

import "./new3.css";

/*
 * /new3: the home page's own layout, made easier to read (new3.css says
 * how). The sections, their order, their grounds and their photographs are
 * the home page's. The opening, the RSVP form, Our Story, the photo band,
 * the closing and the menu are the home page's own components; Events,
 * Logistics, the Registry and the FAQ are copies kept in this folder, on a
 * wider page with larger words.
 */
export function Page({ showRegistry }: { showRegistry: boolean }) {
  useSectionInAddress();
  return (
    <>
      <SiteNav showRegistry={showRegistry} home="/new3" />
      <main id="main" className="n3">
        <Hero />
        <Events />
        <Logistics />
        <Rsvp />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          // The couple are small and right of centre: keep them in the crop
          // on narrow screens.
          position="58% center"
        />
        {showRegistry && <Registry />}
        <OurStoryScroll Shell={Shell} />
        <Faq />
        <Closing />
      </main>
    </>
  );
}
