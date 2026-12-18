/**
 * Prints the couple's own link to the replies page (app/routes/replies.tsx;
 * see app/lib/hosts.server.ts for how it works). It reads nothing from the
 * sheet and writes nothing anywhere.
 *
 *   node --env-file=.env scripts/replies-link.ts
 *
 * Anyone with the link can see every guest's name and answer, so keep it
 * between the two of you. Open it once on each phone or computer; after that
 * the page is at plain /replies on that browser.
 */
import { createHmac } from "node:crypto";

// TO SET: the Charlotte site's own address (the same as siteUrl in
// app/data/wedding.ts).
const SITE = "https://charlotte.example";

const sheetId = process.env.GOOGLE_SHEET_ID?.trim();
if (!sheetId) {
  console.error("Set GOOGLE_SHEET_ID (see .env.example).");
  process.exit(1);
}

// The same sum as hostsKey in app/lib/hosts.server.ts.
const key = createHmac("sha256", sheetId)
  .update("replies-page")
  .digest("base64url")
  .slice(0, 22);
console.log(`${SITE}/replies?k=${key}`);
