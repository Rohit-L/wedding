/**
 * Sends the invitations that scripts/build-invitations.ts built, one email
 * per household, from the couple's Gmail account (GMAIL_USER and
 * GMAIL_APP_PASSWORD, the same account the RSVP confirmations come from).
 *
 * It sends NOTHING unless it is given --send or --test:
 *
 *   npx tsx --env-file=.env scripts/send-invitations.ts
 *       Says what it would send, and checks the Gmail sign-in. No email goes.
 *
 *   npx tsx --env-file=.env scripts/send-invitations.ts --test you@example.com
 *       Sends one invitation to that address, its subject marked "Test:".
 *       It is not recorded as sent.
 *
 *   npx tsx --env-file=.env scripts/send-invitations.ts --send
 *       Sends to every household that has not had one yet. It says how many
 *       and waits for that number to be typed before it sends anything.
 *
 * With --send:
 *   --limit 5            at most five this time (the rest go on a later run)
 *   --only a@b.c,d@e.f   only these households
 * With any of them:
 *   --subject "…"        the subject line, in place of the one below
 *   --list               also print each address (the plain run prints counts)
 *
 * Each email sent is written down at once in emails/out/sent.csv, and a
 * household written there is never sent another, so the script can be stopped
 * and run again, or run after guests are added to the sheet (rebuild first),
 * without anyone hearing twice. Keep that file. emails/out/ is git-ignored:
 * it holds your guests' names and addresses.
 *
 * It reads only emails/out/, never the sheet, so what goes is exactly what
 * was built. If the invitation's wording has changed since, it stops and asks
 * for a rebuild.
 */
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import nodemailer from "nodemailer";

import { couple } from "../app/data/wedding";

const SITE = "https://rohitsophia.com";
const OUT = "emails/out";
const LIST = `${OUT}/invitations.csv`;
const SENT = `${OUT}/sent.csv`;
const TEMPLATES = ["emails/invitation.html", "emails/invitation.txt"];
/** Between one email and the next, so Gmail sees a person's pace, not a burst. */
const PAUSE_MS = 1500;

// ─── What was asked for ────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string) => {
  const at = args.indexOf(name);
  if (at < 0) return undefined;
  const given = args[at + 1];
  if (!given || given.startsWith("--")) stop(`${name} needs a value after it.`);
  return given;
};
function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
const known = ["--send", "--test", "--only", "--limit", "--subject", "--list"];
for (const arg of args) {
  if (arg.startsWith("--") && !known.includes(arg)) stop(`Unknown option ${arg}. Options: ${known.join(", ")}`);
}

const sending = flag("--send");
const testTo = value("--test")?.trim();
const only = value("--only")
  ?.split(",")
  .map((v) => v.trim().toLowerCase())
  .filter(Boolean);
const limitGiven = value("--limit");
const limit = limitGiven === undefined ? undefined : Number(limitGiven);
if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) stop("--limit needs a whole number, 1 or more.");
const subject = value("--subject")?.trim() || `The pleasure of your company — ${couple.combined}`;
if (sending && testTo) stop("Use --send or --test, not both.");

// ─── What was built ────────────────────────────────────────────────────────
if (!existsSync(LIST)) {
  stop(`There is no ${LIST}. Build the invitations first:\n  npx tsx --env-file=.env scripts/build-invitations.ts`);
}
const builtAt = statSync(LIST).mtimeMs;
for (const template of TEMPLATES) {
  if (statSync(template).mtimeMs > builtAt) {
    stop(
      `${template} has changed since the invitations were built. Build them again first:\n` +
        "  npx tsx --env-file=.env scripts/build-invitations.ts",
    );
  }
}

/** Rows of a CSV whose fields are all in double quotes, a quote inside written twice. */
function readCsv(path: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const text = readFileSync(path, "utf8");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      field = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((v) => v !== "")) rows.push(row);
  }
  return rows;
}

type Household = { email: string; id: string; html: string; text: string };
/** The same file name build-invitations.ts gives a household. */
const fileFor = (address: string) => `${OUT}/${address.toLowerCase().replace(/[^a-z0-9@._-]/g, "_")}`;

const [header, ...listed] = readCsv(LIST);
const emailColumn = header?.indexOf("Email") ?? -1;
if (emailColumn < 0) stop(`${LIST} has no Email column. Build the invitations again.`);

const households: Household[] = [];
const unusable: string[] = [];
for (const row of listed) {
  const email = (row[emailColumn] ?? "").trim();
  const file = fileFor(email);
  // One address, with something either side of a single @ and no spaces.
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email) || !existsSync(`${file}.html`) || !existsSync(`${file}.txt`)) {
    unusable.push(email);
    continue;
  }
  households.push({
    email,
    id: email.toLowerCase(),
    html: readFileSync(`${file}.html`, "utf8"),
    text: readFileSync(`${file}.txt`, "utf8"),
  });
}

const sent = new Set(
  existsSync(SENT)
    ? readCsv(SENT)
        .slice(1)
        .map((row) => (row[0] ?? "").trim().toLowerCase())
    : [],
);

if (only) {
  const missing = only.filter((id) => !households.some((h) => h.id === id));
  if (missing.length) stop(`Not among the built invitations: ${missing.join(", ")}`);
}
const waiting = households.filter((h) => !sent.has(h.id) && (!only || only.includes(h.id)));
const going = limit === undefined ? waiting : waiting.slice(0, limit);

// ─── The account they go from ──────────────────────────────────────────────
const user = process.env.GMAIL_USER?.trim();
const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
if (!user || !pass) stop("Set GMAIL_USER and GMAIL_APP_PASSWORD (see .env.example).");
const transport = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user, pass },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
});
const from = { name: couple.combined, address: user };
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

console.log(`Built invitations: ${households.length}`);
console.log(`Already sent:      ${households.filter((h) => sent.has(h.id)).length}`);
console.log(`Still to send:     ${households.filter((h) => !sent.has(h.id)).length}`);
if (unusable.length) {
  console.log(
    `LEFT OUT: ${unusable.length} row(s) of ${LIST} with no usable address or no built files` +
      (flag("--list") ? `: ${unusable.map((v) => v || "(empty)").join(", ")}` : " (add --list to see them)."),
  );
}
console.log(`Subject:           ${subject}`);
console.log(`From:              ${couple.combined}, the account in GMAIL_USER`);

try {
  await transport.verify();
  console.log("Gmail sign-in:     works");
} catch (error) {
  stop(`Gmail would not sign in (${reason(error)}). Nothing was sent.`);
}

// ─── A test ────────────────────────────────────────────────────────────────
if (testTo) {
  const own = households.find((h) => h.id === testTo.toLowerCase());
  // Someone on the list gets their own invitation. Anyone else gets the same
  // card with the site's plain address in place of a household's link, since
  // a link signs its holder in as that household.
  const plain = `${SITE}/#rsvp`;
  const html = own?.html ?? readFileSync(TEMPLATES[0], "utf8").replaceAll("{{LINK}}", plain);
  const text = own?.text ?? readFileSync(TEMPLATES[1], "utf8").replaceAll("{{LINK}}", plain);
  try {
    await transport.sendMail({ from, replyTo: user, to: testTo, subject: `Test: ${subject}`, html, text });
  } catch (error) {
    stop(`The test did not go (${reason(error)}).`);
  }
  console.log(
    `\nTest sent to ${testTo}, ` +
      (own ? "with that household's own link." : "with the site's plain address: it is not on the list, so it has no link of its own.") +
      " Not recorded as sent.",
  );
  process.exit(0);
}

// ─── Nothing to send, or only saying what would go ─────────────────────────
if (flag("--list")) {
  for (const h of going) console.log(`  ${h.email}`);
}
if (!sending) {
  console.log(
    `\nNothing sent. With --send, ${going.length} invitation(s) would go` +
      (only ? " (only the households named)" : "") +
      (limit !== undefined && waiting.length > going.length ? `, and ${waiting.length - going.length} would wait for a later run` : "") +
      ".",
  );
  process.exit(0);
}
if (!going.length) {
  console.log("\nNo one is left to send to.");
  process.exit(0);
}

// ─── Sending ───────────────────────────────────────────────────────────────
const ask = createInterface({ input: process.stdin, output: process.stdout });
const typed = await ask.question(
  `\nThis sends ${going.length} real invitation(s) to your guests, and they cannot be called back.\n` +
    `Type ${going.length} to send them, or anything else to stop: `,
);
ask.close();
if (typed.trim() !== String(going.length)) {
  console.log("Stopped. Nothing was sent.");
  process.exit(0);
}

const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
if (!existsSync(SENT)) writeFileSync(SENT, '"Email","Sent at","Message id"\n');

let done = 0;
for (const h of going) {
  try {
    const info = await transport.sendMail({
      from,
      replyTo: user,
      to: h.email,
      subject,
      html: h.html,
      text: h.text,
    });
    // Written down before the next one goes, so stopping here loses nothing.
    appendFileSync(SENT, [h.email, new Date().toISOString(), String(info.messageId ?? "")].map(quote).join(",") + "\n");
    done++;
    console.log(`${done}/${going.length}  ${h.email}`);
  } catch (error) {
    console.error(
      `\nStopped at ${h.email}: ${reason(error)}\n` +
        `${done} sent and recorded, ${going.length - done} not sent. ` +
        "Run the same command again to carry on from here; no one is sent a second one.",
    );
    process.exit(1);
  }
  if (done < going.length) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
}
console.log(`\nSent ${done} invitation(s). They are recorded in ${SENT}.`);
