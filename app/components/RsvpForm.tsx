import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Form, useActionData, useFetcher } from "react-router";
import type { FetcherWithComponents } from "react-router";

import { thanksPen } from "~/data/thanksPen";
import { AddToCalendar } from "./AddToCalendar";
import { FadeIn } from "./FadeIn";
import { PenText, penTimeline } from "./Pen";

// The tick on the chosen answer (`.rsvp-choice`).
import "./motion.css";
// The confirmation's "Thank you" is written in by hand (Pen.tsx). Times in ms.
// It starts once the card has eased in after the form (see `RsvpForm`).
const THANKS_PEN = penTimeline(thanksPen, { start: 900, msPerUnit: 0.75, pauseScale: 0.35 });

/** How long one step takes to fade out before the next takes its place, in
 *  ms; matches `.rsvp-swap` in app.css. */
const SWAP_OUT_MS = 380;
/** Where the height of a guest's form is remembered between visits, and how
 *  long the room kept for the form takes to ease to its real height (ms). */
const HELD_KEY = "rsvp-form-height";
const HELD_EASE_MS = 500;
/** How long the space takes to close up (or open) around the new step. */
const SWAP_SIZE_MS = 900;

/** One guest's response, as shown in the form and written to the sheet. */
export type GuestEntry = {
  name: string;
  attending: "" | "yes" | "no";
  /** A `mealOptions` id, or "" when none chosen / not attending. */
  mealId: string;
  dietary: string;
};

export type RsvpActionData =
  /** The invitation couldn't be opened or saved (outage, stale form).
   *  `offline`: the request never reached the server (routes/home.tsx). */
  | { step: "error"; error: string; offline?: true }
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
      /** The request never reached the server (routes/home.tsx). */
      offline?: true;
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
  "field-line body-text mt-2 w-full border-0 border-b border-hairline bg-transparent py-2 font-description font-light text-ink placeholder:text-muted focus:outline-none focus:ring-0";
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
 * Uses a fetcher so moving between steps never navigates; `useActionData` is
 * read as a fallback for non-JS document posts.
 *
 * One step eases into the next (the form into the thank-you card, and back
 * for a change): what is showing fades out, the new step takes its place and
 * rises in, the page glides to it, and the space left over closes up (or
 * opens) around it. `.rsvp-swap` in app.css has the fades. With less motion
 * asked for, the steps simply change places.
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

  // What is on screen. It follows `data` at once, except when the step itself
  // changes: then it waits for the outgoing step to fade.
  const [shown, setShown] = useState(data);
  const box = useRef<HTMLDivElement>(null);
  /** The outgoing step's height, kept from the swap until the new step is in. */
  const leaving = useRef<number | null>(null);
  const changingStep = shown !== undefined && data !== undefined && data.step !== shown.step;
  if (data !== shown && !changingStep) setShown(data);

  // The outgoing step fades, then the new one is put in its place.
  useEffect(() => {
    const el = box.current;
    if (!changingStep || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(data);
      return;
    }
    el.dataset.phase = "out";
    const timer = window.setTimeout(() => {
      leaving.current = el.offsetHeight;
      setShown(data);
    }, SWAP_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [changingStep, data]);

  // The new step is in the page but not yet seen: hold the old height, glide
  // to the new step, let it rise in, and ease the height to fit it.
  useLayoutEffect(() => {
    const el = box.current;
    const from = leaving.current;
    if (!el || from === null) return;
    leaving.current = null;
    const inner = el.firstElementChild as HTMLElement;
    const to = inner.offsetHeight;

    // The browser must not shift the page to keep later sections still
    // while this one changes height: the page is being moved on purpose.
    const page = document.documentElement;
    page.style.overflowAnchor = "none";
    const settle = () => {
      el.style.height = "";
      el.style.transition = "";
      el.style.overflow = "";
      delete el.dataset.phase;
      page.style.overflowAnchor = "";
    };

    el.dataset.phase = "pre";
    el.style.overflow = "hidden";
    el.style.height = `${from}px`;
    void el.offsetHeight; // settle the starting point before easing from it
    // Closing up waits until the page has reached the new step, so the page
    // is not moving two ways at once; opening up starts straight away.
    const wait = to < from ? 450 : 0;
    el.style.transition = `height ${SWAP_SIZE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) ${wait}ms`;
    el.style.height = `${to}px`;
    el.dataset.phase = "in";

    // Centre the new step if it fits on screen; otherwise bring its top up
    // under the menu bar.
    const bar = document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 72;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const room = window.innerHeight - bar;
    window.scrollTo({
      top: to + 48 <= room ? top - bar - (room - to) / 2 : top - bar - 24,
      behavior: "smooth",
    });

    const timer = window.setTimeout(settle, wait + SWAP_SIZE_MS + 50);
    return () => {
      window.clearTimeout(timer);
      settle();
    };
  }, [shown]);

  // While the invitation is being found, the form's room is kept for it, so
  // the rest of the page doesn't drop by a screen when the form arrives
  // (`.rsvp-swap.is-opening` in motion.css holds about one guest's form).
  // A guest who has been here before on this screen gets exactly the room
  // their form took last time.
  const held = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    try {
      const last = JSON.parse(localStorage.getItem(HELD_KEY) ?? "null");
      if (last?.width === window.innerWidth && last.height > 0) {
        el.style.setProperty("--rsvp-hold", `${last.height}px`);
      }
    } catch {
      // No storage (private browsing): the usual room is kept.
    }
    held.current = el.offsetHeight;
  }, []);

  // The first step arrives (the form, or a message that the look-up failed):
  // whatever room was kept eases to the room it really needs.
  const arrived = useRef(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || shown === undefined || arrived.current) return;
    arrived.current = true;
    const from = held.current;
    const to = el.offsetHeight;
    if (shown.step === "form") {
      try {
        localStorage.setItem(HELD_KEY, JSON.stringify({ width: window.innerWidth, height: to }));
      } catch {
        // No storage: nothing is remembered.
      }
    }
    if (
      !from ||
      Math.abs(to - from) < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const settle = () => {
      el.style.height = "";
      el.style.transition = "";
      el.style.overflow = "";
    };
    el.style.overflow = "hidden";
    el.style.height = `${from}px`;
    void el.offsetHeight; // settle the starting point before easing from it
    el.style.transition = `height ${HELD_EASE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.height = `${to}px`;
    const timer = window.setTimeout(settle, HELD_EASE_MS + 50);
    return () => {
      window.clearTimeout(timer);
      settle();
    };
  }, [shown]);

  return (
    <div
      ref={box}
      // Dimmed while a reply is on its way (not for the first look-up, when
      // nothing has been shown yet).
      className={`rsvp-swap ${shown === undefined ? "is-opening" : ""} ${
        busy && shown !== undefined ? "is-waiting" : ""
      }`}
      aria-busy={busy || changingStep || undefined}
    >
      <div className="rsvp-swap-inner">
        {shown === undefined ? (
          <FadeIn eager>
            <OpeningStep />
          </FadeIn>
        ) : shown.step === "error" ? (
          <FadeIn eager>
            <ErrorStep fetcher={fetcher} error={shown.error} busy={busy} />
          </FadeIn>
        ) : shown.step === "form" ? (
          <GuestFormStep
            // Remount (resetting local state) when the invite's guest set changes.
            key={shown.guests.map((g) => g.name).join("|")}
            data={shown}
            fetcher={fetcher}
            // Still "sending" while the form fades out for the thank-you, so
            // the line under Send RSVP runs on to its end (below).
            busy={busy || changingStep}
          />
        ) : (
          <FadeIn eager>
            <DonePanel data={shown} fetcher={fetcher} busy={busy} />
          </FadeIn>
        )}
      </div>
    </div>
  );
}

/** Signs the guest out so they can enter a different invitation's email. */
function SwitchEmail() {
  return (
    <Form method="post" action="/enter" className="text-center">
      <input type="hidden" name="intent" value="switch" />
      <button
        type="submit"
        // The padding (taken back by the margin) gives a finger more to hit
        // than the line of words alone.
        className="-my-3 py-3 font-description text-sm font-light text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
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
        className="body-text font-description font-light text-muted"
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
  // Song requests are for a party with someone coming: once every guest has
  // declined, the field folds away (and the server leaves it out).
  const everyoneDeclined =
    entries.length > 0 && entries.every((guest) => guest.attending === "no");

  return (
    <div className="mx-auto max-w-xl">
    <fetcher.Form method="post" action={RSVP_ACTION}>
      <input type="hidden" name="intent" value="submit" />
      <input type="hidden" name="guestCount" value={entries.length} />

      <FadeIn eager>
        <div className="text-center">
          <p className="body-text font-description font-light text-muted">
            We've reserved {seats} for your party. Please respond for each guest
            below.
          </p>
        </div>
      </FadeIn>

      <div className="mt-10 space-y-10">
        {entries.map((guest, i) => (
          <FadeIn key={guest.name + i}>
          <fieldset className="py-2">
            {/* The guest's name, in the script, between the size it had (30px)
                and that of the section's script headings. */}
            <legend className="mb-4 font-heroInitial text-[2rem] leading-[1.2] md:text-[2.5rem]">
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
                  {/* The chosen answer is ticked, the tick drawn in as it is
                      chosen, and the other answer steps back (`.rsvp-choice`
                      in motion.css). */}
                  <div className={`rsvp-choice relative ${cardClass}`}>
                    {option.label}
                    <svg aria-hidden viewBox="0 0 16 16" className="rsvp-tick">
                      <path d="M3 8.6l3.3 3.3L13 4.6" pathLength={1} />
                    </svg>
                  </div>
                </label>
              ))}
            </div>
            <ErrorText id={`g${i}-attending-error`}>
              {errors[`g${i}-attending`]}
            </ErrorText>

            {/* Dietary restrictions, only when accepting. The field is always
                in the form and eases open (`.faq-panel` in app.css, as the
                FAQ's answers do); while shut it cannot be seen or reached,
                and the server ignores it for anyone not attending. It
                shuts more gently than an answer does (`.rsvp-dietary` in
                motion.css). */}
            <div className={`faq-panel rsvp-dietary ${guest.attending === "yes" ? "is-open" : ""}`}>
              <div className="faq-panel-inner">
              {/* As far below the answers as the other fields are below
                  each other, so the label reads with its own field. */}
              <div className="space-y-6 pt-10">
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
              </div>
            </div>
          </fieldset>
          </FadeIn>
        ))}
      </div>

      {/* With the room under each guest (`py-2`), as far below the last
          guest's fields as the fields are below each other. */}
      <FadeIn className="mt-8">
      <div>
        {/* Song requests, unless the whole party has declined. Like the
            dietary field it is always in the form and eases open and shut
            (`.faq-panel`, `.rsvp-dietary`); while shut it cannot be seen or
            reached. The space under it is inside it, so the note below
            keeps its place when it is gone. */}
        <div className={`faq-panel rsvp-dietary ${everyoneDeclined ? "" : "is-open"}`}>
          <div className="faq-panel-inner">
            <div className="pb-10">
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
          </div>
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
      </FadeIn>

      <FadeIn className="mt-8">
      <div className="space-y-6">
        <FormErrorBanner>
          {data.formError ??
            (hasErrors
              ? "Please complete the highlighted responses above."
              : undefined)}
        </FormErrorBanner>

        <div className="flex flex-col items-center gap-4">
          {/* The words stay as they are while the reply is on its way: a
              thin line draws out beneath them, and runs to its end as the
              thank-you arrives (`.rsvp-send` in motion.css). A screen
              reader is told in words. */}
          <button
            type="submit"
            disabled={busy}
            className={`btn btn-ghost rsvp-send ${busy ? "is-sending" : ""}`}
          >
            <span className="rsvp-send-words">Send RSVP</span>
          </button>
          <span role="status" className="sr-only">
            {busy ? "Sending your RSVP…" : ""}
          </span>
        </div>
      </div>
      </FadeIn>
    </fetcher.Form>
      <FadeIn className="mt-8">
        <SwitchEmail />
      </FadeIn>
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
      // `rsvp-done`: its lines arrive one after another (app.css).
      className="rsvp-done mx-auto max-w-xl rounded-sm border border-hairline p-10 text-center"
    >
      <p className="eyebrow text-accent">RSVP received</p>
      {/* Sized in em below, so the script's flourishes have room above. */}
      <h3 className="mt-5 text-[clamp(2.75rem,13vw,3.75rem)]" aria-label="Thank you">
        <PenText id="rsvp-thanks-pen" pen={thanksPen} timeline={THANKS_PEN}>
          Thank you
        </PenText>
      </h3>
      <div className="body-text mt-4 space-y-2 font-description font-light text-muted">
        {data.accepted.length > 0 && (
          <p>
            Celebrating with us:{" "}
            <strong>{listFormat.format(data.accepted)}</strong>. We can't wait
            to see you there!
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
        <p className="body-text mt-6 font-description font-light">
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
