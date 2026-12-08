/**
 * Server-only RSVP persistence backed by a Google Sheet with two tabs:
 *
 *   Tab 1 — Guests:  Timestamp | Name | Email | Attending | Meal | Dietary | Song | Message
 *   Tab 2 — Invites: Full Name | Email | Phone Number
 *
 * The couple maintains ONLY the Invites tab: one row per invited person. The
 * Email ties a household together — everyone sharing an email is one
 * invitation, and that email is what guests type to open their RSVP. The form
 * lists each of those people by their Full Name.
 *
 * The Guests tab is the record of responses and is written entirely by the
 * app: the first time a household submits, one row per person is ADDED; when
 * they come back and change their answers, those same rows are UPDATED in
 * place, so the tab holds at most one row per invited person.
 * Attending/Meal/Dietary are per-guest; Song/Message are per-household
 * (written to each of its rows); Timestamp records when the household last
 * responded.
 *
 * The `.server.ts` suffix guarantees this module (and the service-account
 * secret it reads) is never bundled into the client.
 *
 * Setup (see README): create a Google Cloud service account with the Sheets
 * API enabled, share the sheet with the service account's email as an Editor,
 * then set these environment variables:
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL  – the service account email
 *   GOOGLE_PRIVATE_KEY            – its private key (keep the \n escapes)
 *   GOOGLE_SHEET_ID              – the id from the sheet URL
 *
 * Without those variables, dev serves a SAMPLE invite (so the flow is fully
 * usable locally) and production fails loudly rather than faking success.
 */
import { GoogleSpreadsheet } from "google-spreadsheet";
import type {
  GoogleSpreadsheetRow,
  GoogleSpreadsheetWorksheet,
} from "google-spreadsheet";
import { JWT } from "google-auth-library";

import type { GuestEntry } from "~/components/RsvpForm";
import { mealOptions } from "~/data/wedding";

/** Tab 1 columns — all written by the app on submit. "Name" and "Email" are
 * copied from the person's Invites row. */
const GUEST_HEADERS = [
  "Timestamp",
  "Name",
  "Email",
  "Attending",
  "Meal",
  "Dietary",
  "Song",
  "Message",
] as const;

/** Tab 2 columns, filled by the couple — one row per invited person. Only the
 * REQUIRED subset is validated; the rest is reference data for the couple. */
const INVITE_HEADERS = ["Full Name", "Email", "Phone Number"] as const;
const REQUIRED_INVITE_HEADERS = ["Full Name", "Email"] as const;

/** One invited person, as listed on the Invites tab. */
type Invitee = {
  name: string;
  /** The household email exactly as written in the sheet (trimmed). */
  email: string;
};

export type LookupResult =
  | {
      status: "found";
      guests: GuestEntry[];
      note: string;
      song: string;
    }
  | { status: "not-found" }
  | { status: "error"; message: string };

export type SaveResult =
  | { status: "saved" }
  /** The invite email no longer matches a row in the Invites tab. */
  | { status: "not-found" }
  /** The submitted guests aren't exactly the people on the invitation. */
  | { status: "mismatch" }
  | { status: "error"; message: string };

function readConfig() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!email || !key || !sheetId) return null;
  // Env vars store newlines escaped as literal "\n"; restore them for the PEM.
  return { email, key: key.replace(/\\n/g, "\n"), sheetId };
}

const isProduction = () => process.env.NODE_ENV === "production";

/** Sample invite served in dev when Google Sheets isn't configured. */
const SAMPLE_GUESTS: GuestEntry[] = [
  { name: "Avery Sample", attending: "", mealId: "", dietary: "" },
  { name: "Jordan Sample", attending: "", mealId: "", dietary: "" },
];

const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();

/** Name comparison key: case-insensitive, ignoring extra whitespace. */
const nameKey = (value: unknown) => normalize(value).replace(/\s+/g, " ");

/** "Yes"/"No" (any casing) → form value; anything else means "not answered". */
function parseAttending(value: unknown): GuestEntry["attending"] {
  const v = normalize(value);
  if (v.startsWith("y")) return "yes";
  if (v.startsWith("n")) return "no";
  return "";
}

/** Sheet stores the meal's display name; map it back to the option id. */
function mealIdFromName(value: unknown): string {
  const v = normalize(value);
  return mealOptions.find((m) => m.name.toLowerCase() === v)?.id ?? "";
}

function mealNameFromId(id: string): string {
  return mealOptions.find((m) => m.id === id)?.name ?? id;
}

/**
 * Ensure a tab has the expected header row: seed `headers` when row 1 is
 * blank, and fail loudly when a header row exists but is missing any of
 * `required` — writing against an unrecognized header would silently drop or
 * misalign data. Extra columns beyond `required` are fine.
 *
 * Note: reading `sheet.headerValues` throws until headers are loaded, so we
 * track loadHeaderRow's success with a flag rather than probing the getter.
 */
async function ensureHeaders(
  sheet: GoogleSpreadsheetWorksheet,
  headers: readonly string[],
  required: readonly string[],
  tabDescription: string,
): Promise<void> {
  let hasHeader = false;
  try {
    await sheet.loadHeaderRow();
    hasHeader = sheet.headerValues.length > 0;
  } catch (error) {
    // loadHeaderRow throws for a blank row 1 — the only case where seeding is
    // safe. It ALSO throws for duplicate headers and transient API failures
    // (429/5xx); reseeding then would destructively rewrite the couple's
    // header row, so rethrow anything that isn't the blank-row error.
    const msg = error instanceof Error ? error.message : String(error);
    if (!/No values in the header row|header cells are blank/i.test(msg)) {
      throw error;
    }
  }

  if (!hasHeader) {
    await sheet.setHeaderRow([...headers]);
    return;
  }

  const missing = required.filter((h) => !sheet.headerValues.includes(h));
  if (missing.length > 0) {
    throw new Error(
      `${tabDescription} tab "${sheet.title}" is missing expected column(s): ` +
        `${missing.join(", ")}. See the README for the required layout.`,
    );
  }
}

/** Open the doc and both tabs, validating each tab's header row. */
async function openSheets(config: NonNullable<ReturnType<typeof readConfig>>) {
  const auth = new JWT({
    email: config.email,
    key: config.key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const doc = new GoogleSpreadsheet(config.sheetId, auth);
  await doc.loadInfo();

  const guestsSheet = doc.sheetsByIndex[0];
  const invitesSheet = doc.sheetsByIndex[1];
  if (!guestsSheet || !invitesSheet) {
    throw new Error(
      "The spreadsheet needs two tabs: Guests (first) and Invites (second). " +
        "See the README for the required layout.",
    );
  }

  await ensureHeaders(guestsSheet, GUEST_HEADERS, GUEST_HEADERS, "Guests");
  await ensureHeaders(
    invitesSheet,
    INVITE_HEADERS,
    REQUIRED_INVITE_HEADERS,
    "Invites",
  );

  return { guestsSheet, invitesSheet };
}

/** The people on an invitation, in sheet order (blank names skipped). */
async function findInvitees(
  invitesSheet: GoogleSpreadsheetWorksheet,
  email: string,
): Promise<Invitee[]> {
  const key = normalize(email);
  if (!key) return [];
  const rows = await invitesSheet.getRows();
  return rows
    .filter((row) => normalize(row.get("Email")) === key)
    .map((row) => ({
      name: String(row.get("Full Name") ?? "").trim(),
      email: String(row.get("Email") ?? "").trim(),
    }))
    .filter((person) => person.name !== "");
}

/** A household's existing response rows on the Guests tab, in sheet order. */
async function findResponseRows(
  guestsSheet: GoogleSpreadsheetWorksheet,
  email: string,
): Promise<GoogleSpreadsheetRow[]> {
  const rows = await guestsSheet.getRows();
  const key = normalize(email);
  return rows.filter(
    (row) =>
      normalize(row.get("Email")) === key &&
      String(row.get("Name") ?? "").trim() !== "",
  );
}

/**
 * Pair each invited person with their existing response row, if they have
 * one. Rows are matched by name; two people with the same name in one
 * household are handled by letting each row be claimed only once.
 *
 * A response row whose name is no longer on the invitation (someone was
 * renamed or removed on the Invites tab) is simply left unpaired — the app
 * never deletes rows; that cleanup is the couple's call.
 */
function pairWithResponses(
  invitees: Invitee[],
  responseRows: GoogleSpreadsheetRow[],
): Array<GoogleSpreadsheetRow | undefined> {
  const claimed = new Set<GoogleSpreadsheetRow>();
  return invitees.map((person) => {
    const row = responseRows.find(
      (r) => !claimed.has(r) && nameKey(r.get("Name")) === nameKey(person.name),
    );
    if (row) claimed.add(row);
    return row;
  });
}

/**
 * Look up an invitation by its email. Returns everyone on the Invites tab
 * with that email, each with their previous answers (if the household has
 * responded before) so they see their responses prefilled and can change them.
 */
export async function lookupInvite(email: string): Promise<LookupResult> {
  const config = readConfig();
  if (!config) {
    if (isProduction()) {
      console.error(
        "[RSVP] Google Sheets is not configured in production — lookup failed for:",
        email,
      );
      return {
        status: "error",
        message: "Google Sheets credentials are not configured.",
      };
    }
    console.warn(
      `[RSVP] Google Sheets not configured (dev) — serving the sample invite for "${email}".`,
    );
    return {
      status: "found",
      guests: SAMPLE_GUESTS.map((g) => ({ ...g })),
      note: "",
      song: "",
    };
  }

  try {
    const { guestsSheet, invitesSheet } = await openSheets(config);

    const invitees = await findInvitees(invitesSheet, email);
    if (invitees.length === 0) return { status: "not-found" };

    const responseRows = await findResponseRows(guestsSheet, email);
    const paired = pairWithResponses(invitees, responseRows);

    const guests: GuestEntry[] = invitees.map((person, i) => {
      const row = paired[i];
      return {
        name: person.name,
        attending: parseAttending(row?.get("Attending")),
        mealId: mealIdFromName(row?.get("Meal")),
        dietary: String(row?.get("Dietary") ?? "").trim(),
      };
    });

    // Song/Message are per-household — read them off any answered row.
    const answered = paired.find((row) => row !== undefined);

    return {
      status: "found",
      guests,
      note: String(answered?.get("Message") ?? "").trim(),
      song: String(answered?.get("Song") ?? "").trim(),
    };
  } catch (error) {
    console.error("[RSVP] Failed to look up invite:", error);
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Record a household's responses on the Guests tab: update each person's
 * existing row, or add one if they haven't responded before.
 *
 * The submitted guests must be exactly the people on the invitation (per the
 * Invites tab) before anything is written — so a stale or tampered form can
 * neither add strangers to the sheet nor leave a household half-recorded.
 */
export async function saveInviteRsvp(
  email: string,
  guests: GuestEntry[],
  extras: { note: string; song: string },
): Promise<SaveResult> {
  const config = readConfig();
  if (!config) {
    if (isProduction()) {
      console.error(
        "[RSVP] Google Sheets is not configured in production — submission NOT saved:",
        { email, guests, extras },
      );
      return {
        status: "error",
        message: "Google Sheets credentials are not configured.",
      };
    }
    console.warn(
      "[RSVP] Google Sheets not configured (dev) — submission logged instead:",
      { email, guests, extras },
    );
    return { status: "saved" };
  }

  try {
    const { guestsSheet, invitesSheet } = await openSheets(config);

    const invitees = await findInvitees(invitesSheet, email);
    if (invitees.length === 0) return { status: "not-found" };

    // Match every invited person to a distinct submitted response.
    if (guests.length !== invitees.length) return { status: "mismatch" };
    const unclaimed = [...guests];
    const responses: GuestEntry[] = [];
    for (const person of invitees) {
      const index = unclaimed.findIndex(
        (g) => nameKey(g.name) === nameKey(person.name),
      );
      if (index === -1) return { status: "mismatch" };
      responses.push(...unclaimed.splice(index, 1));
    }

    const responseRows = await findResponseRows(guestsSheet, email);
    const paired = pairWithResponses(invitees, responseRows);

    const respondedAt = new Date().toISOString();
    const newRows: Array<Record<string, string>> = [];
    for (const [i, person] of invitees.entries()) {
      const guest = responses[i];
      const attending = guest.attending === "yes";
      const answers = {
        Timestamp: respondedAt,
        Attending: attending ? "Yes" : "No",
        Meal: attending ? mealNameFromId(guest.mealId) : "",
        Dietary: attending ? guest.dietary : "",
        Song: extras.song,
        Message: extras.note,
      };

      const row = paired[i];
      if (row) {
        row.assign(answers);
        // raw: write values as literal text — never as formulas. Without this,
        // guest input starting with = + - or @ would be evaluated by Sheets
        // (spreadsheet formula injection, e.g. IMPORTXML exfiltration).
        await row.save({ raw: true });
      } else {
        // Name and Email come from the Invites tab, never from the form.
        newRows.push({ ...answers, Name: person.name, Email: person.email });
      }
    }

    if (newRows.length > 0) {
      // One append for all first-time responders; raw for the same reason.
      await guestsSheet.addRows(newRows, { raw: true });
    }

    return { status: "saved" };
  } catch (error) {
    // Log the full submission so a failed write is still recoverable.
    console.error("[RSVP] Failed to write to Google Sheet:", error, {
      email,
      guests,
      extras,
    });
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
