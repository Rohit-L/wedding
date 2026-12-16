import { Closing } from "~/components/Closing";
import { Hero } from "~/components/Hero";
import { OurStorySingle } from "~/components/OurStorySingle";
import { PhotoBand } from "~/components/PhotoBand";
import { SiteNav } from "~/components/SiteNav";
import { useSectionInAddress } from "~/lib/sectionInAddress";

import { Faq } from "./Faq";
import { Registry } from "./Registry";
import { Rsvp } from "./Rsvp";
import { Schedule } from "./Schedule";
import { Travel } from "./Travel";

/*
 * /new9: the home page as it stood at commit a91de86 (14 December 2026), to
 * set beside the home page as it is now. The sections that have changed
 * since (Events, Logistics, Registry, the FAQ, and the shell every section
 * sits in) are copies from that commit, in this folder. Our Story is the
 * one-photo-at-a-time version the page used then. Everything else (the
 * opening, the RSVP form, the photo band, the closing, the menu) is the home
 * page's own, which has not changed.
 *
 * Two things are as they are now, not as they were: the words come from the
 * same data as every other page (so Thursday's place reads "To be
 * announced"), and the travel line says taxi only.
 */
export function Page({ showRegistry }: { showRegistry: boolean }) {
  useSectionInAddress();
  return (
    <>
      <SiteNav showRegistry={showRegistry} home="/new9" />
      <main id="main">
        <Hero />
        <Schedule />
        <Travel />
        <Rsvp />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          // The couple are small and right of centre: keep them in the crop
          // on narrow screens.
          position="58% center"
        />
        {showRegistry && <Registry />}
        <OurStorySingle />
        <Faq />
        <Closing />
      </main>
    </>
  );
}
