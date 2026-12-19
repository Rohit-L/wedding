import type { Route } from "./+types/visit";

import { signedInEmail } from "~/lib/auth.server";
import { recordVisit } from "~/lib/rsvp-store.server";

/** What the guest is looking at the site on, as far as the browser says. */
function deviceFrom(userAgent: string): string {
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/iPad/.test(userAgent)) return "iPad";
  if (/Android/.test(userAgent)) {
    return /Mobile/.test(userAgent) ? "Android phone" : "Android tablet";
  }
  // An iPad asking for desktop sites says it is a Mac, and lands here too.
  if (/Macintosh|Mac OS X/.test(userAgent)) return "Mac";
  if (/Windows/.test(userAgent)) return "Windows";
  return "Other";
}

/**
 * The home page's visit signal (see useVisitSignal in routes/home.tsx): adds a
 * row to the sheet's Visits tab saying the signed-in household has the site
 * open.
 * Waits for the write, so it finishes before the serverless function is
 * frozen; the page isn't waiting on the answer.
 */
export async function action({ request }: Route.ActionArgs) {
  const email = await signedInEmail(request);
  if (email) {
    await recordVisit(email, deviceFrom(request.headers.get("User-Agent") ?? ""));
  }
  return new Response(null, { status: 204 });
}
