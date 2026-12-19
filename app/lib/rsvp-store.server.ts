/**
 * Server-only guest list and RSVP persistence, backed by a Google Sheet with
 * two tabs, found by position:
 *
 *   Tab 1 — Guests:  Timestamp | Name | Email | Friday | Saturday
 *                    (one column per event, named for its day: data/wedding.ts)
 *   Tab 2 — Invites: Full Name | Email | Show Registry
 *
 * and a third the site adds for itself, by name, the first time a guest opens
 * the site (see recordVisit at the end of this file):
 *
 *   Visits: Time | Email | Names | Device   (one row per visit)
 *
 * The couple maintains ONLY the Invites tab: one row per invited person. The
 * Email ties a household together — everyone sharing an email is one
 * invitation, and that email is what guests type to enter the site (see
 * auth.server.ts). It also opens their RSVP, which lists each of those people
 * by their Full Name. "Show Registry" (Yes/No) decides whether that household
 * sees the Registry section.
 *
 * The Guests tab is the record of responses and is written entirely by the
 * app: the first time a household submits, one row per person is ADDED; when
 * they come back and change their answers, those same rows are UPDATED in
 * place, so the tab holds at most one row per invited person.
 * Each event's column holds that person's Yes or No for it; Timestamp records
 * when the household last responded.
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

import type { Answer, GuestEntry } from "~/lib/rsvp-answers";
import { events } from "~/data/wedding";
import { inviteKey, inviteLinkSecret, sameKey } from "~/lib/invite-link.server";

/** Tab 1 columns — all written by the app on submit. "Name" and "Email" are
 * copied from the person's Invites row. */
const GUEST_HEADERS: readonly string[] = [
  "Timestamp",
  "Name",
  "Email",
  // One column per event, named for its day.
  ...events.map((event) => event.day),
];

/** Tab 2 columns, filled by the couple — one row per invited person. Only the
 * REQUIRED subset is validated: without a "Show Registry" column the site
 * still works, with the registry hidden from everyone. */
const SHOW_REGISTRY_HEADER = "Show Registry";
const INVITE_HEADERS = ["Full Name", "Email", SHOW_REGISTRY_HEADER] as const;
const REQUIRED_INVITE_HEADERS = ["Full Name", "Email"] as const;

/** One invited person, as listed on the Invites tab. */
type Invitee = {
  name: string;
  /** The household email exactly as written in the sheet (trimmed). */
  email: string;
};

/** One invitation (household): everyone on the Invites tab sharing an email. */
type InviteRecord = {
  /** The household email as first written in the sheet (trimmed). */
  email: string;
  /** Everyone on the invitation, in sheet order. */
  names: string[];
  /** True only when every person on the invitation is marked "Yes". */
  showRegistry: boolean;
};

export type InviteResult =
  | { status: "found"; email: string; showRegistry: boolean }
  | { status: "not-found" }
  | { status: "error"; message: string };

export type LookupResult =
  | {
      status: "found";
      guests: GuestEntry[];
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
const noAnswers = (): GuestEntry["attending"] =>
  Object.fromEntries(events.map((event) => [event.id, "" as Answer]));
const SAMPLE_GUESTS: GuestEntry[] = [
  { name: "Avery Sample", attending: noAnswers() },
  { name: "Jordan Sample", attending: noAnswers() },
];

const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();

/** Name comparison key: case-insensitive, ignoring extra whitespace. */
const nameKey = (value: unknown) => normalize(value).replace(/\s+/g, " ");

/** A "Show Registry" cell: only an explicit yes (or a ticked checkbox) counts,
 * so a blank or unrecognised value keeps the registry hidden. */
function parseYes(value: unknown): boolean {
  return ["yes", "y", "true", "1"].includes(normalize(value));
}

/** "Yes"/"No" (any casing) → form value; anything else means "not answered". */
function parseAttending(value: unknown): Answer {
  const v = normalize(value);
  if (v.startsWith("y")) return "yes";
  if (v.startsWith("n")) return "no";
  return "";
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

/** What the Guests tab must have if it has a header row at all. */
const GUEST_BASE_HEADERS = ["Timestamp", "Name", "Email"] as const;

/**
 * Make the Guests tab's header row ready for the events as they are now. A
 * blank first row is filled in; a row without Timestamp, Name or Email fails
 * loudly, as above. An event's column that isn't there yet (the tab was set
 * up before the event was, or copied from another sheet) is ADDED after the
 * columns already present: the tab is written only by the site, and nothing
 * already in the row is moved, renamed or removed.
 */
export async function ensureGuestHeaders(
  sheet: GoogleSpreadsheetWorksheet,
): Promise<void> {
  await ensureHeaders(sheet, GUEST_HEADERS, GUEST_BASE_HEADERS, "Guests");
  const missing = GUEST_HEADERS.filter((h) => !sheet.headerValues.includes(h));
  if (missing.length === 0) return;

  // The row as it stands, without any empty cells after its last heading.
  const present = [...sheet.headerValues];
  while (present.length > 0 && !present[present.length - 1]) present.pop();
  const wanted = [...present, ...missing];
  if (wanted.length > sheet.columnCount) {
    await sheet.resize({ rowCount: sheet.rowCount, columnCount: wanted.length });
  }
  await sheet.setHeaderRow(wanted);
  console.warn(
    `[RSVP] Added column(s) to the Guests tab's header row: ${missing.join(", ")}.`,
  );
}

type SheetsConfig = NonNullable<ReturnType<typeof readConfig>>;

/** Open the doc and find both tabs (their header rows are not loaded yet). */
async function openDoc(config: SheetsConfig) {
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

  return { doc, guestsSheet, invitesSheet };
}

/** Open the doc and both tabs, validating each tab's header row. */
async function openSheets(config: SheetsConfig) {
  const { guestsSheet, invitesSheet } = await openDoc(config);

  await ensureGuestHeaders(guestsSheet);
  await ensureHeaders(
    invitesSheet,
    INVITE_HEADERS,
    REQUIRED_INVITE_HEADERS,
    "Invites",
  );

  return { guestsSheet, invitesSheet };
}

/*
 * Google allows this site 60 reads of the sheet a minute, and every guest
 * who opens the page costs some: at three reads a page, twenty guests
 * arriving in the same minute would see the RSVP form fail. So the reads
 * that happen on every page load go through readTab below, which costs one.
 * Saving an RSVP is rarer and still opens the sheet afresh (openSheets).
 */

/** How long the opened spreadsheet (which tabs it has) is kept between
 * requests, so each read doesn't first ask what the tabs are. */
const DOC_CACHE_MS = 10 * 60_000;
let docCache: {
  at: number;
  opened: Awaited<ReturnType<typeof openDoc>>;
} | null = null;

async function openDocCached(config: SheetsConfig) {
  if (docCache && Date.now() - docCache.at < DOC_CACHE_MS) {
    return docCache.opened;
  }
  const opened = await openDoc(config);
  docCache = { at: Date.now(), opened };
  return opened;
}

/** A row of a tab: look a cell up by its column's header. (The sheet
 * library's own rows fit this too.) */
type TabRow = { get(header: string): unknown };

const isRateLimit = (error: unknown) =>
  /\b429\b|quota|rate limit/i.test(
    error instanceof Error ? error.message : String(error),
  );

/**
 * Read a whole tab, header row and all, in ONE request, and hand back its
 * rows. The header row is read along with the rest, so a column the couple
 * has added or moved is seen straight away.
 *
 * Fails loudly, like ensureHeaders, when the tab lacks a `required` column.
 * Returns null when the tab's first row is blank: the caller then takes the
 * slower road that writes the header row in (ensureHeaders).
 */
async function readTab(
  config: SheetsConfig,
  pick: (opened: Awaited<ReturnType<typeof openDoc>>) => GoogleSpreadsheetWorksheet,
  required: readonly string[],
  tabDescription: string,
): Promise<{ headers: string[]; rows: TabRow[] } | null> {
  const read = async () => {
    const sheet = pick(await openDocCached(config));
    const values: unknown[][] = (await sheet.getCellsInRange("A:Z")) ?? [];
    return { sheet, values };
  };

  let result;
  try {
    result = await read();
  } catch (error) {
    // The remembered list of tabs may be out of date (a tab renamed, say):
    // look again once. Not when Google is turning requests away, though —
    // asking twice only makes that worse.
    if (!docCache || isRateLimit(error)) throw error;
    docCache = null;
    result = await read();
  }

  const { sheet, values } = result;
  const headers = (values[0] ?? []).map((cell) => String(cell ?? "").trim());
  if (headers.every((header) => header === "")) return null;

  const missing = required.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    throw new Error(
      `${tabDescription} tab "${sheet.title}" is missing expected column(s): ` +
        `${missing.join(", ")}. See the README for the required layout.`,
    );
  }

  const rows = values.slice(1).map((cells) => ({
    get(header: string) {
      const column = headers.indexOf(header);
      return column === -1 ? undefined : cells[column];
    },
  }));
  return { headers, rows };
}

/**
 * The Invites tab as a lookup by (lower-cased) email. Every page load checks
 * the guest's invitation, so the tab is read at most once a minute per server
 * instance rather than on each request; `maxAgeMs` lets a caller insist on a
 * fresher copy. Writes never use this — they re-read the sheet (openSheets).
 */
const INVITE_CACHE_MS = 60_000;
let inviteCache: { at: number; byEmail: Map<string, InviteRecord> } | null =
  null;
let inviteLoad: Promise<Map<string, InviteRecord>> | null = null;

/**
 * What the copy of the Invites tab already in memory says about an email,
 * without reading the sheet: the household's registry setting, `null` if the
 * copy is fresh and the email isn't on it, or `undefined` if there is no
 * fresh copy to go by. Lets a page render without waiting on the sheet (see
 * requireGuestForPage in auth.server.ts).
 */
export function peekInvite(
  email: string,
): { showRegistry: boolean } | null | undefined {
  if (!inviteCache || Date.now() - inviteCache.at >= INVITE_CACHE_MS) {
    return undefined;
  }
  const record = inviteCache.byEmail.get(normalize(email));
  return record ? { showRegistry: record.showRegistry } : null;
}

async function readInvites(
  config: SheetsConfig,
): Promise<Map<string, InviteRecord>> {
  let tab = await readTab(
    config,
    (opened) => opened.invitesSheet,
    REQUIRED_INVITE_HEADERS,
    "Invites",
  );
  if (!tab) {
    // A brand-new tab with nothing in row 1: write the header row in.
    const { invitesSheet } = await openDoc(config);
    await ensureHeaders(
      invitesSheet,
      INVITE_HEADERS,
      REQUIRED_INVITE_HEADERS,
      "Invites",
    );
    tab = {
      headers: invitesSheet.headerValues,
      rows: await invitesSheet.getRows(),
    };
  }
  const hasRegistryColumn = tab.headers.includes(SHOW_REGISTRY_HEADER);
  if (!hasRegistryColumn) {
    console.warn(
      `[Invites] No "${SHOW_REGISTRY_HEADER}" column on the Invites tab — the registry is hidden from everyone.`,
    );
  }

  const byEmail = new Map<string, InviteRecord>();
  for (const row of tab.rows) {
    const email = String(row.get("Email") ?? "").trim();
    const name = String(row.get("Full Name") ?? "").trim();
    if (!email || !name) continue;
    const allowed =
      hasRegistryColumn && parseYes(row.get(SHOW_REGISTRY_HEADER));
    const record = byEmail.get(normalize(email));
    if (record) {
      record.names.push(name);
      record.showRegistry = record.showRegistry && allowed;
    } else {
      byEmail.set(normalize(email), {
        email,
        names: [name],
        showRegistry: allowed,
      });
    }
  }
  return byEmail;
}

async function loadInvites(
  config: SheetsConfig,
  maxAgeMs = INVITE_CACHE_MS,
): Promise<Map<string, InviteRecord>> {
  if (inviteCache && Date.now() - inviteCache.at < maxAgeMs) {
    return inviteCache.byEmail;
  }
  // Share one read between requests that arrive while it is in flight.
  inviteLoad ??= readInvites(config)
    .then((byEmail) => {
      inviteCache = { at: Date.now(), byEmail };
      return byEmail;
    })
    .finally(() => {
      inviteLoad = null;
    });
  return inviteLoad;
}

/** A household's invitation, re-reading the sheet once if it isn't in the
 * cached copy (so someone only just added to the Invites tab gets in). */
async function findInviteRecord(
  config: SheetsConfig,
  email: string,
): Promise<InviteRecord | undefined> {
  const key = normalize(email);
  if (!key) return undefined;
  return (
    (await loadInvites(config)).get(key) ??
    (await loadInvites(config, 5_000)).get(key)
  );
}

/**
 * Find the invitation for an email: used at the door (/enter) and on every
 * page load to check the guest is still invited and whether they see the
 * registry.
 */
export async function findInvite(email: string): Promise<InviteResult> {
  const config = readConfig();
  if (!config) {
    if (isProduction()) {
      console.error(
        "[Invites] Google Sheets is not configured in production — cannot check:",
        email,
      );
      return {
        status: "error",
        message: "Google Sheets credentials are not configured.",
      };
    }
    // Dev without a sheet: any email is the sample invite, registry included.
    return { status: "found", email: email.trim(), showRegistry: true };
  }

  try {
    const record = await findInviteRecord(config, email);
    if (!record) return { status: "not-found" };
    return {
      status: "found",
      email: record.email,
      showRegistry: record.showRegistry,
    };
  } catch (error) {
    console.error("[Invites] Failed to check the invite list:", error);
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Find the invitation a household's own link belongs to (the `k` code in the
 * link; see invite-link.server.ts). The code is compared against each
 * household on the Invites tab, which is a hundred or so cheap checks.
 */
export async function findInviteByKey(key: string): Promise<InviteResult> {
  const config = readConfig();
  const secret = inviteLinkSecret();
  // Without a sheet there are no households to match (dev lets any email in
  // through the form instead).
  if (!config || !secret || !/^[\w-]{22}$/.test(key)) {
    return { status: "not-found" };
  }

  try {
    const match = (invites: Map<string, InviteRecord>) => {
      for (const record of invites.values()) {
        if (sameKey(inviteKey(record.email, secret), key)) return record;
      }
      return undefined;
    };
    // As for an email: look again once if it isn't on the copy in memory, for
    // a household only just added to the tab.
    const record =
      match(await loadInvites(config)) ??
      match(await loadInvites(config, 5_000));
    if (!record) return { status: "not-found" };
    return {
      status: "found",
      email: record.email,
      showRegistry: record.showRegistry,
    };
  } catch (error) {
    console.error("[Invites] Failed to check an invitation link:", error);
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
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

/** A household's response rows among a Guests tab's rows, in sheet order. */
function responsesFor<Row extends TabRow>(rows: Row[], email: string): Row[] {
  const key = normalize(email);
  return rows.filter(
    (row) =>
      normalize(row.get("Email")) === key &&
      String(row.get("Name") ?? "").trim() !== "",
  );
}

/** A household's existing response rows on the Guests tab, as rows that can
 * be written back (for saving). */
async function findResponseRows(
  guestsSheet: GoogleSpreadsheetWorksheet,
  email: string,
): Promise<GoogleSpreadsheetRow[]> {
  return responsesFor(await guestsSheet.getRows(), email);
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
function pairWithResponses<Row extends TabRow>(
  invitees: Invitee[],
  responseRows: Row[],
): Array<Row | undefined> {
  const claimed = new Set<Row>();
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
      guests: SAMPLE_GUESTS.map((g) => ({ ...g, attending: { ...g.attending } })),
    };
  }

  try {
    // Who is invited comes from the (briefly cached) Invites tab; their
    // answers are always read fresh from the Guests tab.
    const record = await findInviteRecord(config, email);
    if (!record) return { status: "not-found" };
    const invitees: Invitee[] = record.names.map((name) => ({
      name,
      email: record.email,
    }));

    let tab = await readTab(
      config,
      (opened) => opened.guestsSheet,
      GUEST_BASE_HEADERS,
      "Guests",
    );
    if (!tab || GUEST_HEADERS.some((h) => !tab!.headers.includes(h))) {
      // A brand-new tab with nothing in row 1, or one whose header row has
      // no column yet for one of the events: write what is missing in.
      const { guestsSheet } = await openDoc(config);
      await ensureGuestHeaders(guestsSheet);
      tab = {
        headers: [...guestsSheet.headerValues],
        rows: await guestsSheet.getRows(),
      };
    }
    const responseRows = responsesFor(tab.rows, email);
    const paired = pairWithResponses(invitees, responseRows);

    const guests: GuestEntry[] = invitees.map((person, i) => {
      const row = paired[i];
      return {
        name: person.name,
        attending: Object.fromEntries(
          events.map((event) => [event.id, parseAttending(row?.get(event.day))]),
        ),
      };
    });

    return { status: "found", guests };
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
): Promise<SaveResult> {
  const config = readConfig();
  if (!config) {
    if (isProduction()) {
      console.error(
        "[RSVP] Google Sheets is not configured in production — submission NOT saved:",
        { email, guests },
      );
      return {
        status: "error",
        message: "Google Sheets credentials are not configured.",
      };
    }
    console.warn(
      "[RSVP] Google Sheets not configured (dev) — submission logged instead:",
      JSON.stringify({ email, guests }),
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
      const answers: Record<string, string> = { Timestamp: respondedAt };
      for (const event of events) {
        answers[event.day] = guest.attending[event.id] === "yes" ? "Yes" : "No";
      }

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
    console.error(
      "[RSVP] Failed to write to Google Sheet:",
      error,
      JSON.stringify({ email, guests }),
    );
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}


/* ──────────────────────────────────────────────────────────────────────────
   Visits: who has opened the site, and when
   ────────────────────────────────────────────────────────────────────────── */

/** The Visits tab — written entirely by the app: a log with one row per
 * visit, newest at the bottom. "Time" is New York time, written so the sheet
 * reads it as a date. */
const VISITS_TAB = "Visits";
const VISIT_HEADERS = ["Time", "Email", "Names", "Device"] as const;

/** "2027-01-05 19:42:10", New York time. */
const visitTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
  dateStyle: "short",
  timeStyle: "medium",
});

/** The Visits tab, kept between requests so recording visits is a single
 * write with nothing read first; dropped again if a call on it fails (say
 * the tab was renamed). */
let visitsSheet: GoogleSpreadsheetWorksheet | null = null;

async function openVisits(
  config: SheetsConfig,
): Promise<GoogleSpreadsheetWorksheet> {
  if (visitsSheet) return visitsSheet;
  const { doc } = await openDocCached(config);
  let sheet = doc.sheetsByTitle[VISITS_TAB];
  if (!sheet) {
    // Not in the remembered list of tabs: look again before adding it, in
    // case another server instance has only just done so.
    await doc.loadInfo();
    sheet = doc.sheetsByTitle[VISITS_TAB];
  }
  if (sheet) {
    await ensureHeaders(sheet, VISIT_HEADERS, VISIT_HEADERS, "Visits");
  } else {
    // Added after the tabs the couple already has, so Guests and Invites
    // keep their places.
    sheet = await doc.addSheet({
      title: VISITS_TAB,
      headerValues: [...VISIT_HEADERS],
    });
  }
  visitsSheet = sheet;
  return sheet;
}

/**
 * Visits are written a few seconds' worth at a time. Google allows 60 writes
 * a minute, shared with saving RSVPs, and a wave of guests opening the site
 * mustn't use them up: however many arrive within VISIT_BATCH_MS, they go to
 * the sheet as one write.
 */
const VISIT_BATCH_MS = 3_000;
let waitingVisits: Array<{ time: string; email: string; device: string }> = [];
let visitWrite: Promise<void> | null = null;

async function writeVisits(config: SheetsConfig): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, VISIT_BATCH_MS));
  // From here on, a visit that arrives starts the next batch.
  const batch = waitingVisits;
  waitingVisits = [];
  visitWrite = null;

  try {
    const rows = [];
    for (const visit of batch) {
      const record = await findInviteRecord(config, visit.email);
      if (!record) continue;
      rows.push({
        Time: visit.time,
        Email: record.email,
        Names: record.names.join(", "),
        Device: visit.device,
      });
    }
    if (rows.length === 0) return;
    const sheet = await openVisits(config);
    await sheet.addRows(rows);
  } catch (error) {
    visitsSheet = null;
    console.error("[Visits] Could not record visits:", error, batch.length);
  }
}

/**
 * Add a row to the Visits tab: this household has the site open, now, on
 * this kind of device. Rows are only ever added, so visits that arrive
 * together can't trip over each other. The promise settles once the row is
 * written (a few seconds later; see VISIT_BATCH_MS).
 *
 * Nothing a guest sees depends on this, so it never throws: a failure is
 * logged and the visit goes unrecorded. It does nothing for an email that
 * isn't on the Invites tab, or in dev without a sheet.
 */
export function recordVisit(email: string, device: string): Promise<void> {
  const config = readConfig();
  if (!config) return Promise.resolve();

  waitingVisits.push({ time: visitTime.format(new Date()), email, device });
  visitWrite ??= writeVisits(config);
  return visitWrite;
}

/* ──────────────────────────────────────────────────────────────────────────
   Replies: who has answered, for the couple's own page (routes/replies.tsx)
   ────────────────────────────────────────────────────────────────────────── */

/** Everyone invited, sorted by where their answer stands. Names only: no
 * emails leave the server for this. */
export type Replies = {
  /** For each event, in order: who has accepted and who has declined it, in
   * sheet order. */
  events: Array<{ day: string; name: string; accepted: string[]; declined: string[] }>;
  /** Households with someone still to answer: those people, and whether
   * anyone in the household has opened the site (per the Visits tab). */
  waiting: Array<{ names: string[]; opened: boolean }>;
};

export type RepliesResult =
  | { status: "found"; replies: Replies }
  | { status: "error"; message: string };

/**
 * Read where every invitation stands. READ-ONLY: it never writes to the
 * sheet (unlike the page-load reads above it doesn't even add a missing
 * header row; a tab that isn't set up yet just counts as empty).
 */
export async function readReplies(): Promise<RepliesResult> {
  const config = readConfig();
  if (!config) {
    if (isProduction()) {
      return {
        status: "error",
        message: "Google Sheets credentials are not configured.",
      };
    }
    // Dev without a sheet: the sample household, nobody answered yet.
    return {
      status: "found",
      replies: {
        events: events.map((event) => ({
          day: event.day,
          name: event.name,
          accepted: [],
          declined: [],
        })),
        waiting: [{ names: SAMPLE_GUESTS.map((g) => g.name), opened: false }],
      },
    };
  }

  try {
    // A fresh copy of the guest list, not the minute-old one page loads use.
    const invites = await loadInvites(config, 5_000);
    const guests = await readTab(
      config,
      (opened) => opened.guestsSheet,
      [],
      "Guests",
    );

    // The emails that have opened the site. No Visits tab yet (nobody has
    // opened it), or one that can't be read: nobody counts as having opened.
    const openedBy = new Set<string>();
    try {
      const { doc } = await openDocCached(config);
      const sheet = doc.sheetsByTitle[VISITS_TAB];
      if (sheet) {
        const visits = await readTab(config, () => sheet, [], "Visits");
        for (const row of visits?.rows ?? []) {
          const email = normalize(row.get("Email"));
          if (email) openedBy.add(email);
        }
      }
    } catch (error) {
      console.error("[Replies] Could not read the Visits tab:", error);
    }

    const replies: Replies = {
      events: events.map((event) => ({
        day: event.day,
        name: event.name,
        accepted: [],
        declined: [],
      })),
      waiting: [],
    };
    for (const record of invites.values()) {
      const invitees = record.names.map((name) => ({ name, email: record.email }));
      const paired = pairWithResponses(
        invitees,
        responsesFor(guests?.rows ?? [], record.email),
      );
      const unanswered: string[] = [];
      invitees.forEach((person, i) => {
        // Someone with any event still blank has yet to answer.
        let blank = false;
        events.forEach((event, e) => {
          const attending = parseAttending(paired[i]?.get(event.day));
          if (attending === "yes") replies.events[e].accepted.push(person.name);
          else if (attending === "no") replies.events[e].declined.push(person.name);
          else blank = true;
        });
        if (blank) unanswered.push(person.name);
      });
      if (unanswered.length > 0) {
        replies.waiting.push({
          names: unanswered,
          opened: openedBy.has(normalize(record.email)),
        });
      }
    }
    return { status: "found", replies };
  } catch (error) {
    console.error("[Replies] Failed to read the replies:", error);
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
