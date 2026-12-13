import { useEffect } from "react";
import { data } from "react-router";

import type { Route } from "./+types/home";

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
import { handleRsvpAction } from "~/lib/rsvp-action.server";
import { useSectionInAddress } from "~/lib/sectionInAddress";

export async function loader({ request }: Route.LoaderArgs) {
  // Answered without waiting on the sheet where it can be; the RSVP form's
  // own request re-checks the guest once the page is up (see auth.server.ts).
  const { guest, setCookie } = await requireGuestForPage(request);
  // Only what the page needs: whether this household sees the registry.
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

/** The RSVP form (in the RSVP section below) posts here, as `/?index`. */
export async function action({ request }: Route.ActionArgs) {
  return handleRsvpAction(request);
}

/** How long a browser waits before reporting another visit. */
const VISIT_GAP_MS = 30 * 60 * 1000;
const VISIT_KEY = "visit-reported-at";

/**
 * Tells the server that this household has the site open, for the sheet's
 * Visits tab (routes/visit.ts). It is sent in the background once the page is
 * up, and at most once every half hour per browser, so reloading or coming
 * back to the tab doesn't count again.
 */
function useVisitSignal() {
  useEffect(() => {
    try {
      const last = Number(window.localStorage.getItem(VISIT_KEY)) || 0;
      if (Date.now() - last < VISIT_GAP_MS) return;
      window.localStorage.setItem(VISIT_KEY, String(Date.now()));
    } catch {
      // No storage (a private window, say): report this visit anyway.
    }
    navigator.sendBeacon?.("/visit");
  }, []);
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { showRegistry } = loaderData;
  useVisitSignal();
  useSectionInAddress();
  return (
    <>
      <SiteNav showRegistry={showRegistry} />
      <main id="main">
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
        {/* The carousel in its refined look; without `refined` it is the
            carousel as it was. */}
        <OurStory refined />
        <Faq />
        <Closing />
      </main>
    </>
  );
}
