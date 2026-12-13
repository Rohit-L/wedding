/**
 * Server-only: each household's own link into the site, for the invitation
 * and RSVP confirmation emails. Opening it signs the household in, so nobody
 * has to type their email (see the loader in routes/enter.tsx).
 *
 * The link carries a code, not the email:
 *
 *   https://rohitsophia.com/enter?k=Q3v0c1Zb9m2LrT4yHk8PwA#rsvp
 *
 * The code is worked out from the household's email and a secret, so nothing
 * has to be stored: scripts/build-invitations.ts makes the codes when it
 * builds the emails, and the site recognises them by making them again. It
 * cannot be turned back into the email, nor guessed for another household.
 *
 * The secret is the Google service account's private key, which the site and
 * the script must both already have in order to read the sheet at all; so
 * the two always agree with no extra setup. It does mean that replacing that
 * key retires every link already sent: a guest who opens an old one simply
 * lands on the sign-in page and types their email as before.
 *
 * Like the email gate itself this is a privacy screen, not a lock: whoever
 * has the link is let in as that household, so forwarding the email forwards
 * the invitation.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** What the codes are made with, or null where the sheet isn't set up. */
export function inviteLinkSecret(): string | null {
  const key = process.env.GOOGLE_PRIVATE_KEY;
  // The same key can be stored with real line breaks or with "\n" written
  // out (see readConfig in rsvp-store.server.ts); both must give one answer.
  return key ? key.replace(/\\n/g, "\n").trim() : null;
}

/** The code for a household's email: 22 letters, digits, "-" and "_". */
export function inviteKey(email: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`invite-link:${email.trim().toLowerCase()}`)
    .digest("base64url")
    .slice(0, 22);
}

/** Whether two codes are the same, without giving away how alike they are. */
export function sameKey(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** The path and query of a household's link (add the site and a #section). */
export function invitePath(email: string, secret: string): string {
  return `/enter?k=${inviteKey(email, secret)}`;
}
