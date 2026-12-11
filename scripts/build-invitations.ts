/**
 * Builds one invitation email per household from the Invites tab, ready to
 * send. READ-ONLY: it never writes to the sheet.
 *
 *   npx tsx --env-file=.env scripts/build-invitations.ts
 *
 * Everyone who shares an email address on the Invites tab is one household,
 * greeted together ("Dear Sophia and Rohit,"). Each household gets an .html
 * and .txt file in emails/out/ (named after its email), plus invitations.csv
 * listing every email and greeting. emails/out/ is git-ignored: it holds your
 * guests' names and emails.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { JWT } from "google-auth-library";
import { GoogleSpreadsheet } from "google-spreadsheet";

import { invitationGreeting } from "../app/lib/invitation-greeting";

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

const escapeHtml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const html = readFileSync("emails/invitation.html", "utf8");
const text = readFileSync("emails/invitation.txt", "utf8");

mkdirSync("emails/out", { recursive: true });
const csv = ['"Email","Greeting","Names"'];
for (const { email: address, names } of households.values()) {
  const greeting = invitationGreeting(names);
  const file = address.toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
  writeFileSync(`emails/out/${file}.html`, html.replaceAll("{{GREETING}}", escapeHtml(greeting)));
  writeFileSync(`emails/out/${file}.txt`, text.replaceAll("{{GREETING}}", greeting));
  csv.push([address, greeting, names.join("; ")].map((v) => `"${v.replace(/"/g, '""')}"`).join(","));
}
writeFileSync("emails/out/invitations.csv", csv.join("\n") + "\n");

console.log(`Built ${households.size} invitations in emails/out/ (open invitations.csv to see every greeting).`);
