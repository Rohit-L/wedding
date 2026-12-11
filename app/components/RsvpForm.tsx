import { useEffect, useState } from "react";
import { Form, useActionData, useFetcher } from "react-router";
import type { FetcherWithComponents } from "react-router";

import { thanksPen } from "~/data/thanksPen";
import { AddToCalendar } from "./AddToCalendar";
import { PenText, penTimeline } from "./Pen";

// The confirmation's "Thank you" is written in by hand (Pen.tsx). Times in ms.
const THANKS_PEN = penTimeline(thanksPen, { start: 350, msPerUnit: 0.75, pauseScale: 0.35 });

/** One guest's response, as shown in the form and written to the sheet. */
export type GuestEntry = {
  name: string;
  attending: "" | "yes" | "no";
  /** A `mealOptions` id, or "" when none chosen / not attending. */
  mealId: string;
  dietary: string;
};

export type RsvpActionData =
  /** The invitation couldn't be opened or saved (outage, stale form). */
  | { step: "error"; error: string }
  /** The invite's guests, plus validation errors on a failed submit. */
  | {
      step: "form";
      guests: GuestEntry[];
      note: string;
      song: string;
      /** Field errors keyed `g<index>-attending` / `g<index>-meal`. */
      errors?: Record<string, string>;
      /** Non-field error, e.g. the Google Sheet write failed. */
      formError?: string;
    }
  /** Saved. */
  | { step: "done"; accepted: string[]; declined: string[] };

/**
 * Where the form posts: the home route's `action` (`?index` addresses an index
 * route). The `#rsvp` only matters without JavaScript, where the reply is a
 * full page load — it brings the guest back to this section.
 */
const RSVP_ACTION = "/?index#rsvp";

const labelClass =
  "block text-xs font-medium uppercase tracking-[0.12em] text-muted";
// `field-line` (app.css): an accent line draws in along the field's underline
// when it is focused.
const inputClass =
  "field-line mt-2 w-full border-0 border-b border-hairline bg-transparent py-2 font-description font-extralight text-ink placeholder:text-muted focus:outline-none focus:ring-0";
const cardClass =
  "flex min-h-[3rem] w-full items-center justify-center rounded-sm border border-ink bg-transparent px-4 py-3 text-center text-[0.8125rem] font-medium uppercase tracking-[0.08em] transition-colors peer-[:not(:checked)]:hover:bg-ink/15 peer-checked:bg-ink peer-checked:text-[rgb(var(--btn-hover-text,var(--color-page)))] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink";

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
 * The RSVP for the signed-in guest. They already gave their email at the door
 * (/enter), so there is no lookup step: on arrival this asks the server for
 * their invitation and shows the form straight away.
 *
 *   1. The form lists everyone invited under their email (names come from the
 *      Invites tab) — accept/decline per guest, prefilled with any previous
 *      answers.
 *   2. Submitting adds or updates their rows on the Guests tab of the sheet.
 *
 * Uses a fetcher so moving between steps never navigates or scrolls the page;
 * `useActionData` is read as a fallback for non-JS document posts.
 */
export function RsvpForm() {
  const fetcher = useFetcher<RsvpActionData>();
  const navigationData = useActionData() as RsvpActionData | undefined;
  const data = fetcher.data ?? navigationData;
  const busy = fetcher.state !== "idle";

  // Open the guest's invitation as soon as the page is up.
  useEffect(() => {
    if (data === undefined && fetcher.state === "idle") {
      fetcher.submit({ intent: "lookup" }, { method: "post", action: RSVP_ACTION });
    }
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (data === undefined) return <OpeningStep />;

  if (data.step === "error") {
    return <ErrorStep fetcher={fetcher} error={data.error} busy={busy} />;
  }

  if (data.step === "form") {
    return (
      <GuestFormStep
        // Remount (resetting local state) when the invite's guest set changes.
        key={data.guests.map((g) => g.name).join("|")}
        data={data}
        fetcher={fetcher}
        busy={busy}
      />
    );
  }

  return <DonePanel data={data} fetcher={fetcher} busy={busy} />;
}

/** Signs the guest out so they can enter a different invitation's email. */
function SwitchEmail() {
  return (
    <Form method="post" action="/enter" className="text-center">
      <input type="hidden" name="intent" value="switch" />
      <button
        type="submit"
        className="font-description text-sm font-extralight text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
      >
        Not your invitation? Use a different email
      </button>
    </Form>
  );
}

/* ── Opening the invitation ────────────────────────────────────────────── */

function OpeningStep() {
  return (
    <div className="mx-auto max-w-md text-center">
      <p
        role="status"
        className="font-description font-extralight text-muted"
      >
        Finding your invitation…
      </p>
      {/* Without JavaScript the invitation can't open itself. */}
      <noscript>
        <form method="post" action={RSVP_ACTION} className="mt-6">
          <input type="hidden" name="intent" value="lookup" />
          <button type="submit" className="btn btn-ghost">
            Open your RSVP
          </button>
        </form>
      </noscript>
    </div>
  );
}

function ErrorStep({
  fetcher,
  error,
  busy,
}: {
  fetcher: FetcherWithComponents<RsvpActionData>;
  error: string;
  busy: boolean;
}) {
  return (
    <div className="mx-auto max-w-md space-y-6 text-center">
      <FormErrorBanner>{error}</FormErrorBanner>
      <fetcher.Form method="post" action={RSVP_ACTION}>
        <input type="hidden" name="intent" value="lookup" />
        <button type="submit" disabled={busy} className="btn btn-ghost">
          {busy ? "One moment…" : "Try again"}
        </button>
      </fetcher.Form>
      <SwitchEmail />
    </div>
  );
}

/* ── Respond for every guest ──────────────────────────────────── */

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

  const seats = `${numberWord(entries.length)} ${entries.length === 1 ? "seat" : "seats"}`;

  return (
    <div className="mx-auto max-w-xl">
    <fetcher.Form method="post" action={RSVP_ACTION}>
      <input type="hidden" name="intent" value="submit" />
      <input type="hidden" name="guestCount" value={entries.length} />

      <div className="text-center">
        <p className="font-description font-extralight text-muted">
          We've reserved {seats} for your party. Please respond for each guest
          below.
        </p>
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
      <div className="mt-8">
        <SwitchEmail />
      </div>
    </div>
  );
}

/* ── Confirmation ─────────────────────────────────────────────── */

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
      className="mx-auto max-w-xl rounded-sm border border-hairline p-10 text-center"
    >
      <p className="eyebrow text-accent">RSVP received</p>
      {/* Sized in em below, so the script's flourishes have room above. */}
      <h3 className="mt-5 text-[clamp(2.75rem,13vw,3.75rem)]" aria-label="Thank you">
        <PenText id="rsvp-thanks-pen" pen={thanksPen} timeline={THANKS_PEN}>
          Thank you
        </PenText>
      </h3>
      <div className="mt-4 space-y-2 font-description font-extralight text-muted">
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
                Thank you for letting us know. Your presence will be missed.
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

      {/* For anyone coming: saves the wedding days to their calendar. */}
      {!allDeclined && (
        <p className="mt-6 font-description font-extralight">
          <AddToCalendar className="underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink" />
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <fetcher.Form method="post" action={RSVP_ACTION}>
          <input type="hidden" name="intent" value="lookup" />
          <button type="submit" disabled={busy} className="btn btn-ghost">
            {busy ? "One moment…" : "Make a change"}
          </button>
        </fetcher.Form>
      </div>
    </div>
  );
}
