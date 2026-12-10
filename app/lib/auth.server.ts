/**
 * Server-only site-wide gate: guests enter the email their invitation was
 * sent to (see routes/enter.tsx), and it is remembered in a signed session
 * cookie.
 *
 * This is a privacy screen, not a security boundary — it keeps search engines
 * and passers-by off the site, not someone who knows a guest's email. The
 * email is also what opens that household's RSVP and decides whether they see
 * the registry, so the session-signing key (SESSION_SECRET) must be set in
 * production: without it the cookie could be forged for any household.
 */
import { createCookieSessionStorage, redirect } from "react-router";

import { findInvite } from "./rsvp-store.server";

const secret = process.env.SESSION_SECRET;
if (!secret && import.meta.env.PROD) {
  console.warn(
    "SESSION_SECRET is not set — using an insecure default. Set it in your " +
      "production environment so guest sessions can't be forged.",
  );
}

const sessionStorage = createCookieSessionStorage<{ email: string }>({
  cookie: {
    name: "__wedding_session",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secrets: [secret || "dev-only-insecure-secret-change-me"],
    secure: import.meta.env.PROD,
    maxAge: 60 * 60 * 24 * 180, // 180 days
  },
});

/** The signed-in guest, as checked against the Invites tab on this request. */
export type Guest = {
  /** The household email, as written on the Invites tab. */
  email: string;
  /** Whether this household is shown the Registry section. */
  showRegistry: boolean;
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
 * Returns the signed-in guest, or throws a redirect to `/enter`. The
 * originally requested path rides along as `?redirectTo=` so the guest lands
 * back where they were headed (e.g. a `/rsvp` link from an invitation).
 *
 * The email is re-checked against the Invites tab (briefly cached) each time:
 * someone taken off the list is signed out, and a change to their "Show
 * Registry" cell takes effect within a minute. If the sheet can't be reached
 * the guest stays signed in, with the registry hidden.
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
  return {
    email,
    showRegistry: invite.status === "found" && invite.showRegistry,
  };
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
