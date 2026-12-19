/**
 * Server-only: who may open the replies page (routes/replies.tsx), which
 * lists every guest by name with where their answer stands.
 *
 * It opens for the couple's own emails, with the page's password. Someone
 * signed in to the site (the email gate, auth.server.ts) with one of those
 * emails is asked for the password only; anyone else is asked for both, so
 * the page also opens for an email that is not on the guest list. A signed
 * cookie then remembers that email on that browser.
 *
 * Neither the emails nor the password is written in this repository, which
 * anyone can read. Both come from the environment (see .env.example):
 *
 *   REPLIES_EMAILS    the emails that may open the page, separated by commas
 *   REPLIES_PASSWORD  the page's password
 *
 * With either one unset the address answers "not found" to everybody.
 */
import { createCookie } from "react-router";

import { signedInEmail } from "./auth.server";
import { sameKey } from "./invite-link.server";

const same = (email: string) => email.trim().toLowerCase();

/** The emails that may open the page (none if the setting is missing). */
function hostEmails(): string[] {
  return (process.env.REPLIES_EMAILS ?? "").split(",").map(same).filter(Boolean);
}

/** The page's password, or null if it hasn't been set. */
function password(): string | null {
  return process.env.REPLIES_PASSWORD?.trim() || null;
}

// Signed with the same key as the guest session (auth.server.ts).
const unlockedCookie = createCookie("__charlotte_host", {
  httpOnly: true,
  // For the whole site, not only "/replies": the page's data is asked for
  // at "/replies.data", which a cookie kept to "/replies" is not sent to.
  path: "/",
  sameSite: "lax",
  secrets: [process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me"],
  secure: import.meta.env.PROD,
  maxAge: 60 * 60 * 24 * 180, // 180 days
});

/** Where a request for the page stands. */
export type RepliesAccess =
  /** The emails or the password haven't been set: there is no page. */
  | { status: "closed" }
  /** Not opened on this browser yet. `email` is one of the couple's that the
   * browser is signed in to the site with, if it is, so only the password
   * need be asked. */
  | { status: "locked"; email: string | null }
  /** Opened on this browser, for one of the couple's emails. */
  | { status: "open" };

export async function repliesAccess(request: Request): Promise<RepliesAccess> {
  const emails = hostEmails();
  if (!password() || emails.length === 0) return { status: "closed" };

  // The cookie holds the email the page was opened for, so it stops opening
  // the page once that email is taken off the list.
  const openedFor = await unlockedCookie.parse(request.headers.get("Cookie"));
  if (typeof openedFor === "string" && emails.includes(openedFor)) {
    return { status: "open" };
  }

  const signedIn = await signedInEmail(request);
  const email = signedIn && emails.includes(same(signedIn)) ? same(signedIn) : null;
  return { status: "locked", email };
}

/** Whether `value` is one of the emails that may open the page. */
export function isHostEmail(value: unknown): value is string {
  return typeof value === "string" && hostEmails().includes(same(value));
}

/** Whether `value` is the page's password. */
export function isRepliesPassword(value: unknown): boolean {
  const real = password();
  return real !== null && typeof value === "string" && sameKey(value.trim(), real);
}

/** The `Set-Cookie` header that remembers the password as entered for `email`. */
export function rememberUnlocked(email: string): Promise<string> {
  return unlockedCookie.serialize(same(email));
}
