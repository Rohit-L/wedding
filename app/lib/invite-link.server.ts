/**
 * Server-only: each household's own link into the site, for the invitation
 * and RSVP confirmation emails. Opening it signs the household in, so nobody
 * has to type their email (see the loader in routes/enter.tsx).
 *
 * The link carries a code, not the email:
 *
 *   https://charlotte.example/enter?k=Q3v0c1Zb9m2LrT4yHk8PwA#rsvp
 *
 * The code is worked out from the household's email and a secret, so nothing
 * has to be stored: scripts/build-invitations.ts makes the codes when it
 * builds the emails, and the site recognises them by making them again. It
 * cannot be turned back into the email, nor guessed for another household.
 *
 * The secret is the sheet's id (GOOGLE_SHEET_ID): the long unguessable part
 * of the sheet's address, which the site and the script must both already
 * have, and have the same, to be reading the same guest list at all. So the
 * two always agree with no extra setup. (The service account's private key
 * was tried first and doesn't work for this: an account can have several
 * keys, and the site and a laptop needn't hold the same one.) Moving the
 * guest list to another sheet retires every link already sent: a guest who
 * opens an old one simply lands on the sign-in page and types their email as
 * before.
 *
 * This asks no more of the id than the gate already does. Anyone who can see
 * the sheet's id can see the sheet, and so every guest's email, which is all
 * the sign-in page asks for. Like the gate itself it is a privacy screen, not
 * a lock: whoever has a link is let in as that household, so forwarding the
 * email forwards the invitation.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** What the codes are made with, or null where the sheet isn't set up. */
export function inviteLinkSecret(): string | null {
  return process.env.GOOGLE_SHEET_ID?.trim() || null;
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
