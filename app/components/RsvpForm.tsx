import { useState } from "react";
import { Link, useActionData, useFetcher } from "react-router";
import type { FetcherWithComponents } from "react-router";

/** One guest's response, as shown in the form and written to the sheet. */
export type GuestEntry = {
  name: string;
  attending: "" | "yes" | "no";
  /** A `mealOptions` id, or "" when none chosen / not attending. */
  mealId: string;
  dietary: string;
};

export type RsvpActionData =
  /** Step 1 — the email lookup failed (bad email / unknown invite / outage). */
  | { step: "lookup"; error: string; email: string }
  /** Step 2 — the invite's guests, plus validation errors on a failed submit. */
  | {
      step: "form";
      email: string;
      totalGuests: number;
      guests: GuestEntry[];
      note: string;
      song: string;
      /** Field errors keyed `g<index>-attending` / `g<index>-meal`. */
      errors?: Record<string, string>;
      /** Non-field error, e.g. the Google Sheet write failed. */
      formError?: string;
    }
  /** Step 3 — saved. */
  | { step: "done"; email: string; accepted: string[]; declined: string[] };

const labelClass =
  "block text-xs font-medium uppercase tracking-[0.12em] text-muted";
const inputClass =
  "mt-2 w-full border-0 border-b border-hairline bg-transparent py-2 text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-0";
const cardClass =
  "flex min-h-[3rem] w-full items-center justify-center rounded-sm border border-ink bg-transparent px-4 py-3 text-center text-[0.8125rem] font-medium uppercase tracking-[0.08em] transition-colors peer-checked:bg-ink peer-checked:text-[rgb(72_17_30)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink";

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
  "twenty",
];

/** 1 → "one", 2 → "two", … up to twenty; larger numbers stay as digits. */
function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

function ErrorText({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 text-sm italic text-ink" role="alert">
      {children}
    </p>
  );
}

function FormErrorBanner({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-center text-sm italic text-ink">
      {children}
    </p>
  );
}

/**
 * Two-step RSVP flow:
 *
 *   1. The guest enters the email address on their invitation (it acts as the
 *      invite's "password").
 *   2. The form lists every guest on that invitation — accept/decline and a
 *      meal choice per guest, prefilled with any previous answers — and the
 *      submission updates the matching rows in the Google Sheet.
 *
 * Uses a fetcher so moving between steps never navigates or scrolls the page;
 * `useActionData` is read as a fallback for non-JS document posts.
 */
export function RsvpForm() {
  const fetcher = useFetcher<RsvpActionData>();
  const navigationData = useActionData() as RsvpActionData | undefined;
  const data = fetcher.data ?? navigationData;
  const busy = fetcher.state !== "idle";

  const view = data;

  if (view === undefined || view.step === "lookup") {
    return (
      <LookupStep
        fetcher={fetcher}
        error={view?.error}
        email={view?.email ?? ""}
      />
    );
  }

  if (view.step === "form") {
    return (
      <GuestFormStep
        // Remount (resetting local state) when the invite's guest set changes.
        key={`${view.email}|${view.guests.map((g) => g.name).join("|")}`}
        data={view}
        fetcher={fetcher}
        busy={busy}
      />
    );
  }

  return <DonePanel data={view} fetcher={fetcher} busy={busy} />;
}

/* ── Step 1 — find the invitation ──────────────────────────────────────── */

function LookupStep({
  fetcher,
  error,
  email,
}: {
  fetcher: FetcherWithComponents<RsvpActionData>;
  error?: string;
  email: string;
}) {
  return (
    <fetcher.Form
      method="post"
      action="/rsvp"
      className="mx-auto max-w-md text-center"
    >
      <input type="hidden" name="intent" value="lookup" />
      <div className="text-left">
        <label htmlFor="rsvp-email" className={labelClass}>
          Email on your invitation
        </label>
        <input
          id="rsvp-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={email}
          className={inputClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "rsvp-email-error" : undefined}
        />
        <ErrorText id="rsvp-email-error">{error}</ErrorText>
      </div>
    </fetcher.Form>
  );
}

/* ── Step 2 — respond for every guest ──────────────────────────────────── */

function GuestFormStep({
  data,
  fetcher,
  busy,
}: {
  data: Extract<RsvpActionData, { step: "form" }>;
  fetcher: FetcherWithComponents<RsvpActionData>;
  busy: boolean;
}) {
  // Local state is seeded from the server response (which includes any
  // previous answers) and is authoritative from then on; the component
  // remounts (via key) whenever a different guest list arrives.
  const [entries, setEntries] = useState<GuestEntry[]>(() =>
    data.guests.map((g) => ({ ...g })),
  );
  const [note, setNote] = useState(data.note);
  const [song, setSong] = useState(data.song);

  // Server errors, minus the ones the guest has since fixed. The cleared list
  // resets whenever a new response arrives (adjust-state-during-render).
  const [cleared, setCleared] = useState<string[]>([]);
  const [lastData, setLastData] = useState(data);
  if (lastData !== data) {
    setLastData(data);
    setCleared([]);
  }
  const errors = Object.fromEntries(
    Object.entries(data.errors ?? {}).filter(([key]) => !cleared.includes(key)),
  );
  const hasErrors = Object.keys(errors).length > 0;

  const updateEntry = (
    index: number,
    patch: Partial<GuestEntry>,
    clearError?: string,
  ) => {
    setEntries((prev) =>
      prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    );
    if (clearError) setCleared((prev) => [...prev, clearError]);
  };

  const seats = `${numberWord(data.totalGuests)} ${data.totalGuests === 1 ? "seat" : "seats"}`;

  return (
    <fetcher.Form method="post" action="/rsvp" className="mx-auto max-w-xl">
      <input type="hidden" name="intent" value="submit" />
      <input type="hidden" name="inviteEmail" value={data.email} />
      <input type="hidden" name="totalGuests" value={data.totalGuests} />
      <input type="hidden" name="guestCount" value={entries.length} />

      <div className="text-center">
        <p className="font-description font-extralight text-muted">
          We've reserved {seats} for your party. Please respond for each guest
          below.
        </p>
        {data.totalGuests !== data.guests.length && (
          <p className="mt-2 font-description text-sm font-extralight text-muted">
            Missing someone from this list? Please reach out to us directly.
          </p>
        )}
      </div>

      <div className="mt-10 space-y-10">
        {entries.map((guest, i) => (
          <fieldset key={guest.name + i} className="py-2">
            <legend className="mb-4 font-heroInitial text-3xl">
              {guest.name}
            </legend>
            <input type="hidden" name={`guest-${i}-name`} value={guest.name} />

            {/* Attending? */}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { value: "yes", label: "Joyfully accepts" },
                { value: "no", label: "Regretfully declines" },
              ].map((option) => (
                <label key={option.value} className="flex cursor-pointer">
                  <input
                    type="radio"
                    name={`guest-${i}-attending`}
                    value={option.value}
                    checked={guest.attending === option.value}
                    onChange={() =>
                      updateEntry(
                        i,
                        { attending: option.value as "yes" | "no" },
                        `g${i}-attending`,
                      )
                    }
                    className="peer sr-only"
                    aria-invalid={errors[`g${i}-attending`] ? true : undefined}
                    aria-describedby={
                      errors[`g${i}-attending`]
                        ? `g${i}-attending-error`
                        : undefined
                    }
                  />
                  <div className={cardClass}>{option.label}</div>
                </label>
              ))}
            </div>
            <ErrorText id={`g${i}-attending-error`}>
              {errors[`g${i}-attending`]}
            </ErrorText>

            {/* Dietary restrictions, only when accepting */}
            {guest.attending === "yes" && (
              <div className="mt-6 space-y-6">
                <div>
                  <label htmlFor={`guest-${i}-dietary`} className={labelClass}>
                    Dietary restrictions{" "}
                    <span className="normal-case">(optional)</span>
                  </label>
                  <input
                    id={`guest-${i}-dietary`}
                    name={`guest-${i}-dietary`}
                    type="text"
                    value={guest.dietary}
                    onChange={(e) =>
                      updateEntry(i, { dietary: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </fieldset>
        ))}
      </div>

      <div className="mt-10 space-y-8">
        <div>
          <label htmlFor="rsvp-song" className={labelClass}>
            Song requests <span className="normal-case">(optional)</span>
          </label>
          <input
            id="rsvp-song"
            name="song"
            type="text"
            value={song}
            onChange={(e) => setSong(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="rsvp-note" className={labelClass}>
            A note for the couple{" "}
            <span className="normal-case">(optional)</span>
          </label>
          <textarea
            id="rsvp-note"
            name="note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>

      <div className="mt-8 space-y-6">
        <FormErrorBanner>
          {data.formError ??
            (hasErrors
              ? "Please complete the highlighted responses above."
              : undefined)}
        </FormErrorBanner>

        <div className="flex flex-col items-center gap-4">
          <button type="submit" disabled={busy} className="btn btn-ghost">
            {busy ? "Sending…" : "Send RSVP"}
          </button>
        </div>
      </div>
    </fetcher.Form>
  );
}

/* ── Step 3 — confirmation ─────────────────────────────────────────────── */

function DonePanel({
  data,
  fetcher,
  busy,
}: {
  data: Extract<RsvpActionData, { step: "done" }>;
  fetcher: FetcherWithComponents<RsvpActionData>;
  busy: boolean;
}) {
  const allDeclined = data.accepted.length === 0;
  const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

  return (
    <div
      role="status"
      className="mx-auto max-w-xl rounded-sm border border-hairline bg-page p-10 text-center"
    >
      <p className="eyebrow text-accent">RSVP received</p>
      <h3 className="mt-4 font-display text-3xl">Thank you!</h3>
      <div className="mt-4 space-y-2 text-muted">
        {data.accepted.length > 0 && (
          <p>
            Celebrating with us:{" "}
            <strong>{listFormat.format(data.accepted)}</strong>. We can't wait
            to see you there.
          </p>
        )}
        {data.declined.length > 0 && (
          <p>
            {allDeclined ? (
              <>
                We'll miss you, but thank you for letting us know. We'll be
                thinking of you on the day.
              </>
            ) : (
              <>
                We'll miss <strong>{listFormat.format(data.declined)}</strong> —
                thank you for letting us know.
              </>
            )}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
        <Link to="/#top" className="btn btn-primary">
          Back to home
        </Link>
        <fetcher.Form method="post" action="/rsvp">
          <input type="hidden" name="intent" value="lookup" />
          <input type="hidden" name="email" value={data.email} />
          <button type="submit" disabled={busy} className="btn btn-ghost">
            {busy ? "One moment…" : "Make a change"}
          </button>
        </fetcher.Form>
      </div>
    </div>
  );
}
