/**
 * Server-only site-wide gate: guests enter the email their invitation was
 * sent to (see routes/enter.tsx), and it is remembered in a signed session
 * cookie.
 *
 * This is a privacy screen, not a security boundary — it keeps search engines
 * and passers-by off the site, not someone who knows a guest's email. The
 * email is also what opens that household's RSVP, so the session-signing key
 * (SESSION_SECRET) must be set in production: without it the cookie could be
 * forged for any household.
 */
import { createCookieSessionStorage, redirect } from "react-router";

import { findInvite, peekInvite } from "./rsvp-store.server";

const secret = process.env.SESSION_SECRET;
if (!secret && import.meta.env.PROD) {
  console.warn(
    "SESSION_SECRET is not set — using an insecure default. Set it in your " +
      "production environment so guest sessions can't be forged.",
  );
}

const sessionStorage = createCookieSessionStorage<{ email: string }>({
  cookie: {
    // Its own name, so that on one computer it never mixes with the cookie of
    // the couple's other wedding site (both are at localhost in development).
    name: "__charlotte_session",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secrets: [secret || "dev-only-insecure-secret-change-me"],
    secure: import.meta.env.PROD,
    maxAge: 60 * 60 * 24 * 180, // 180 days
  },
});

/** The signed-in guest. */
export type Guest = {
  /** The household email, as written on the Invites tab. */
  email: string;
};

async function getSession(request: Request) {
  return sessionStorage.getSession(request.headers.get("Cookie"));
}

/** `/enter`, carrying the originally requested path as `?redirectTo=`. */
function enterPath(request: Request): string {
  const { pathname } = new URL(request.url);
  return pathname && pathname !== "/"
    ? `/enter?redirectTo=${encodeURIComponent(pathname)}`
    : "/enter";
}

/**
 * Returns the signed-in guest as the Invites tab has them right now, or
 * throws a redirect to `/enter`. The originally requested path rides along as
 * `?redirectTo=` so the guest lands back where they were headed.
 *
 * This waits on the sheet (briefly cached): someone taken off the list is
 * signed out. If the sheet can't be reached the guest stays signed in.
 */
export async function requireGuest(request: Request): Promise<Guest> {
  const session = await getSession(request);
  const email = session.get("email");
  if (!email) throw redirect(enterPath(request));

  const invite = await findInvite(email);
  if (invite.status === "not-found") {
    throw redirect(enterPath(request), {
      headers: { "Set-Cookie": await sessionStorage.destroySession(session) },
    });
  }
  return { email };
}

/**
 * The signed-in guest for rendering a page, without making the page wait on
 * the sheet: reading it takes most of a second, and nothing on the page
 * depends on what it says.
 *
 * So the cookie is taken at its word, unless a fresh copy of the Invites tab
 * already in memory says the email is no longer on it. The RSVP form asks
 * for the household's invitation as soon as the page is up, and that request
 * does wait on the sheet (requireGuest): it signs out someone taken off the
 * list.
 */
export async function requireGuestForPage(request: Request): Promise<Guest> {
  const session = await getSession(request);
  const email = session.get("email");
  if (!email) throw redirect(enterPath(request));
  if (peekInvite(email) === false) return requireGuest(request);
  return { email };
}

/** The email in the request's sign-in cookie, or null. It is not checked
 * against the Invites tab here. */
export async function signedInEmail(request: Request): Promise<string | null> {
  return (await getSession(request)).get("email") ?? null;
}

/**
 * Validates a user-supplied post-sign-in destination: only same-site absolute
 * paths are allowed (no `//evil.example` protocol-relative escapes).
 */
export function safeRedirect(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

/** Throws a redirect to `/` if the request already carries a guest session. */
export async function redirectIfSignedIn(request: Request): Promise<void> {
  const session = await getSession(request);
  if (session.get("email")) {
    throw redirect("/");
  }
}

/** Builds the `Set-Cookie` header that signs a guest in with their email. */
export async function createGuestCookie(email: string): Promise<string> {
  const session = await sessionStorage.getSession();
  session.set("email", email);
  return sessionStorage.commitSession(session);
}

/** Builds the `Set-Cookie` header that signs the guest out. */
export async function clearGuestCookie(request: Request): Promise<string> {
  return sessionStorage.destroySession(await getSession(request));
}
