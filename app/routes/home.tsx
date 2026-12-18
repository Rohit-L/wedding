import { useEffect } from "react";
import { data, useSearchParams } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/home";

import { Closing } from "~/components/Closing";
import { Faq } from "~/components/Faq";
import { Hero } from "~/components/Hero";
import { LogisticsSwitcher, logisticsVersion } from "~/components/logistics";
import { OurStoryScroll } from "~/components/OurStoryScroll";
import { PhotoBand } from "~/components/PhotoBand";
import { Registry } from "~/components/Registry";
import { Rsvp } from "~/components/Rsvp";
import type { GuestEntry, RsvpActionData } from "~/components/RsvpForm";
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

/*
 * With poor signal a request can fail to reach the server at all. Left
 * alone, that replaces the whole page with an error. The three functions
 * below keep the page up instead: the RSVP form says it couldn't get through
 * and offers to try again, and the page keeps what it already has. They only
 * step in when nothing came back; an answer from the server, whatever it
 * says, passes straight through.
 */

/** A request that never got an answer (each browser words it differently). */
const noAnswer = (error: unknown) =>
  error instanceof TypeError &&
  /fetch|load failed|network/i.test(error.message);

/** What the home page last heard from the server, for when it can't ask. */
let lastLoaded: { showRegistry: boolean } | undefined;

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  try {
    lastLoaded = await serverLoader();
    return lastLoaded;
  } catch (error) {
    if (!noAnswer(error) || !lastLoaded) throw error;
    return lastLoaded;
  }
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs): Promise<RsvpActionData> {
  // A copy: the request itself is the one sent to the server.
  const form = await request.clone().formData();
  try {
    return await serverAction();
  } catch (error) {
    if (!noAnswer(error)) throw error;
  }

  if (form.get("intent") !== "submit") {
    return {
      step: "error",
      error:
        "We couldn't reach the site just now. Please check your connection and try again.",
      offline: true,
    };
  }
  // Their answers go back into the form as they were, with a note that
  // nothing has been saved yet.
  const count = Number(form.get("guestCount")) || 0;
  const guests: GuestEntry[] = Array.from({ length: count }, (_, i) => {
    const attending = String(form.get(`guest-${i}-attending`) ?? "");
    return {
      name: String(form.get(`guest-${i}-name`) ?? ""),
      attending: attending === "yes" || attending === "no" ? attending : "",
      mealId: String(form.get(`guest-${i}-meal`) ?? ""),
      dietary: String(form.get(`guest-${i}-dietary`) ?? ""),
    };
  });
  return {
    step: "form",
    guests,
    note: String(form.get("note") ?? ""),
    song: String(form.get("song") ?? ""),
    formError:
      "We couldn't reach the site just now, so your RSVP isn't saved yet. Please check your connection and try again.",
    offline: true,
  };
}

/** After a request that never got through there is nothing new to fetch, and
 * asking would only fail the same way. */
export function shouldRevalidate({
  actionResult,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    actionResult &&
    typeof actionResult === "object" &&
    "offline" in actionResult
  ) {
    return false;
  }
  return defaultShouldRevalidate;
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
  // Remembered for clientLoader, which the first page load doesn't go through.
  lastLoaded ??= { showRegistry };
  useVisitSignal();
  useSectionInAddress();
  // Another way of showing the Logistics section, to compare:
  // /?logistics=band shows it in place of the home page's own, with a bar
  // for switching between the two (components/logistics). Guests, who arrive
  // without that in the address, get the page as it was.
  const [search] = useSearchParams();
  const askedLogistics = search.get("logistics");
  const OtherLogistics = logisticsVersion(askedLogistics);
  return (
    <>
      <SiteNav showRegistry={showRegistry} />
      <main id="main">
        <Hero />
        <Schedule />
        {OtherLogistics ? <OtherLogistics /> : <Travel />}
        <Rsvp />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          // The couple are small and right of centre: keep them in the crop
          // on narrow screens.
          position="58% center"
        />
        {showRegistry && <Registry />}
        {/* Told by scrolling, as /new8 tells it. (The earlier versions are
            still in components: OurStoryRow, OurStorySingle, OurStory.) */}
        <OurStoryScroll />
        <Faq />
        <Closing />
      </main>
      {askedLogistics !== null && <LogisticsSwitcher asked={askedLogistics} />}
    </>
  );
}
