import { useEffect } from "react";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/home";

import type { GuestEntry, RsvpActionData } from "~/components/RsvpForm";
import { events } from "~/data/wedding";
import { requireGuestForPage } from "~/lib/auth.server";
import { dayContact, type DayContact } from "~/lib/contact.server";
import { handleRsvpAction } from "~/lib/rsvp-action.server";
import { HomePage } from "~/home/Page";

// The opening, the row of photographs and the photograph seen whole are in
// site.css; everything else the page looks like is in home.css.
import "~/site/site.css";
import "~/home/home.css";

export async function loader({ request }: Route.LoaderArgs) {
  // Answered without waiting on the sheet where it can be; the RSVP form's
  // own request re-checks the guest once the page is up (see auth.server.ts).
  await requireGuestForPage(request);
  // Beyond being let in, the page needs one thing from the server: who to
  // reach on the day, which is kept out of the repository
  // (lib/contact.server.ts).
  return { signedIn: true as const, contact: dayContact() };
}

/** The RSVP form (in the page's RSVP section) posts here, as `/?index`. */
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
let lastLoaded: { signedIn: true; contact: DayContact | null } | undefined;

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
  const guests: GuestEntry[] = Array.from({ length: count }, (_, i) => ({
    name: String(form.get(`guest-${i}-name`) ?? ""),
    attending: Object.fromEntries(
      events.map((event) => {
        const answer = String(form.get(`guest-${i}-${event.id}`) ?? "");
        return [event.id, answer === "yes" || answer === "no" ? answer : ""];
      }),
    ),
  }));
  return {
    step: "form",
    guests,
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
  // Remembered for clientLoader, which the first page load doesn't go through.
  lastLoaded ??= loaderData;
  useVisitSignal();
  // The page is app/home (Page.tsx, home.css), opening on the photograph
  // that the sign-in page shows (app/site/Opening.tsx).
  return <HomePage contact={loaderData.contact} />;
}
