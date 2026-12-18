/**
 * Builds one invitation email per household from the Invites tab, ready to
 * send. READ-ONLY: it never writes to the sheet.
 *
 *   npx tsx --env-file=.env scripts/build-invitations.ts
 *
 * Everyone who shares an email address on the Invites tab is one household,
 * greeted together ("Dear Sophia and Rohit,"). Each household gets an .html
 * and .txt file in emails/out/ (named after its email), plus invitations.csv
 * listing every email, greeting and link. emails/out/ is git-ignored: it
 * holds your guests' names and emails.
 *
 * Each invitation carries the household's own link to the RSVP, which opens
 * the site without signing in (app/lib/invite-link.server.ts). When it has
 * built them, the script asks the live site whether it recognises one of the
 * links, and says so; if it doesn't, the links would only bring guests to
 * the sign-in page, so sort that out before sending.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { JWT } from "google-auth-library";
import { GoogleSpreadsheet } from "google-spreadsheet";

import { invitationGreeting } from "../app/lib/invitation-greeting";
import { inviteLinkSecret, invitePath } from "../app/lib/invite-link.server";

// TO SET: the Charlotte site's own address (the same as siteUrl in
// app/data/wedding.ts).
const SITE = "https://charlotte.example";

const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
const sheetId = process.env.GOOGLE_SHEET_ID;
if (!email || !key || !sheetId) {
  console.error("Set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY and GOOGLE_SHEET_ID (see .env.example).");
  process.exit(1);
}

const doc = new GoogleSpreadsheet(
  sheetId,
  new JWT({ email, key, scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"] }),
);
await doc.loadInfo();
const invites = doc.sheetsByIndex[1];
if (!invites) throw new Error("The spreadsheet needs an Invites tab (the second tab).");
await invites.loadHeaderRow();

// Group everyone on the Invites tab by email, in sheet order.
const households = new Map<string, { email: string; names: string[] }>();
for (const row of await invites.getRows()) {
  const address = String(row.get("Email") ?? "").trim();
  const name = String(row.get("Full Name") ?? "").trim();
  if (!address || !name) continue;
  const id = address.toLowerCase();
  const household = households.get(id) ?? { email: address, names: [] };
  household.names.push(name);
  households.set(id, household);
}

// What the links' codes are made with: the sheet's id, which the site has
// too (checked above to be set).
const secret = inviteLinkSecret()!;
const linkFor = (address: string) => `${SITE}${invitePath(address, secret)}#rsvp`;

const escapeHtml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const html = readFileSync("emails/invitation.html", "utf8");
const text = readFileSync("emails/invitation.txt", "utf8");

mkdirSync("emails/out", { recursive: true });
const csv = ['"Email","Greeting","Names","Link"'];
for (const { email: address, names } of households.values()) {
  const greeting = invitationGreeting(names);
  const link = linkFor(address);
  const file = address.toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
  writeFileSync(
    `emails/out/${file}.html`,
    html.replaceAll("{{GREETING}}", escapeHtml(greeting)).replaceAll("{{LINK}}", escapeHtml(link)),
  );
  writeFileSync(
    `emails/out/${file}.txt`,
    text.replaceAll("{{GREETING}}", greeting).replaceAll("{{LINK}}", link),
  );
  csv.push(
    [address, greeting, names.join("; "), link].map((v) => `"${v.replace(/"/g, '""')}"`).join(","),
  );
}
writeFileSync("emails/out/invitations.csv", csv.join("\n") + "\n");

console.log(`Built ${households.size} invitations in emails/out/ (open invitations.csv to see every greeting and link).`);

// Does the live site recognise these links? It answers a link it knows by
// sending the guest on to the home page, and one it doesn't with the sign-in
// page. One household's link is enough to tell: they are all made the same way.
const first = households.values().next().value;
if (first) {
  try {
    const answer = await fetch(linkFor(first.email).replace(/#.*$/, ""), { redirect: "manual" });
    const sentOn = answer.status >= 300 && answer.status < 400 && answer.headers.get("location") === "/";
    console.log(
      sentOn
        ? `Checked with ${SITE}: it recognises the links.`
        : `WARNING: ${SITE} did not recognise a link (it answered ${answer.status}). ` +
            "Guests would land on the sign-in page. Either the site isn't deployed with " +
            "invitation links yet, or it reads a different sheet (GOOGLE_SHEET_ID) from the one here.",
    );
  } catch (error) {
    console.log(`Couldn't reach ${SITE} to check the links: ${error instanceof Error ? error.message : error}`);
  }
}
