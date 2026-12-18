/**
 * Server-only: the couple's own way into the replies page (routes/replies.tsx),
 * which lists every guest by name with where their answer stands.
 *
 * It opens with a link of its own, made the same way as a household's
 * invitation link (invite-link.server.ts): a code worked out from the sheet's
 * id, which only someone who can already see the guest list has.
 *
 *   https://charlotte.example/replies?k=Q3v0c1Zb9m2LrT4yHk8PwA
 *
 * Opening the link once leaves a signed cookie on that browser, and the page
 * is then at plain /replies. Without the cookie the address answers "not
 * found", as an address that doesn't exist does. Signing in as a guest never
 * opens it.
 *
 * To see the link, run (it prints the link and nothing else):
 *
 *   node --env-file=.env scripts/replies-link.ts
 */
import { createHmac } from "node:crypto";
import { createCookie } from "react-router";

import { inviteLinkSecret, sameKey } from "./invite-link.server";

/** The code in the couple's link, or null where the sheet isn't set up. */
export function hostsKey(): string | null {
  const secret = inviteLinkSecret();
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update("replies-page")
    .digest("base64url")
    .slice(0, 22);
}

// Signed with the same key as the guest session (auth.server.ts).
const hostsCookie = createCookie("__wedding_hosts", {
  httpOnly: true,
  // Sent to the replies page and nowhere else on the site.
  path: "/replies",
  sameSite: "lax",
  secrets: [process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me"],
  secure: import.meta.env.PROD,
  maxAge: 60 * 60 * 24 * 180, // 180 days
});

/** Whether `key` is the code in the couple's link. */
export function isHostsKey(key: string): boolean {
  const real = hostsKey();
  return real !== null && sameKey(key, real);
}

/** The `Set-Cookie` header that remembers this browser as the couple's. */
export function rememberHost(): Promise<string> {
  return hostsCookie.serialize("yes");
}

/**
 * Whether this browser has opened the couple's link. In development with no
 * sheet set up there is no link to open, and the page (which then shows the
 * sample household) is open to whoever is running the site.
 */
export async function isHost(request: Request): Promise<boolean> {
  if (!hostsKey()) return !import.meta.env.PROD;
  return (await hostsCookie.parse(request.headers.get("Cookie"))) === "yes";
}
