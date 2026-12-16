import { Closing } from "~/components/Closing";
import { Hero } from "~/components/Hero";
import { OurStory } from "~/components/OurStory";
import { PhotoBand } from "~/components/PhotoBand";
import { SiteNav } from "~/components/SiteNav";
import { useSectionInAddress } from "~/lib/sectionInAddress";

import { DressCode } from "./DressCode";
import { Faq } from "./Faq";
import { Registry } from "./Registry";
import { Rsvp } from "./Rsvp";
import { Schedule } from "./Schedule";
import { Travel } from "./Travel";

/*
 * /new9: the home page as it stood at commit 9db92e8 (the morning of 14
 * December 2026), to set beside the home page as it is now. The sections
 * that have changed since (Events, Logistics, Registry, the FAQ, and the
 * shell every section sits in) are copies from that commit, in this folder.
 * Dress Code was a section of its own then, and Our Story was the carousel
 * in its refined look. Everything else (the opening, the RSVP form, the
 * photo band, the closing, the menu) is the home page's own, which has not
 * changed in any way that shows.
 *
 * Two things are as they are now, not as they were: the words come from the
 * same data as every other page (so Thursday's place reads "To be
 * announced" and the black tie note is the current one), and the travel line
 * says taxi only.
 */
export function Page({ showRegistry }: { showRegistry: boolean }) {
  useSectionInAddress();
  return (
    <>
      <SiteNav showRegistry={showRegistry} home="/new9" dressCode />
      {/* The small labels and the guest's name in the RSVP are held at the
          sizes they had then (the home page's have since changed: the labels
          from 11px to 12px, the name from 30px to a little larger). */}
      <main id="main" className="[&_.eyebrow]:text-[0.6875rem] [&_fieldset>legend]:text-3xl">
        <Hero />
        <Schedule />
        <DressCode />
        <Travel />
        <Rsvp light={!showRegistry} />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          // The couple are small and right of centre: keep them in the crop
          // on narrow screens.
          position="58% center"
        />
        {showRegistry && <Registry />}
        {/* The carousel in its refined look. */}
        <OurStory refined />
        <Faq />
        <Closing />
      </main>
    </>
  );
}
