import { data, Form, redirect, useActionData, useNavigation } from "react-router";

import type { Route } from "./+types/replies";
import {
  isHostEmail,
  isRepliesPassword,
  rememberUnlocked,
  repliesAccess,
} from "~/lib/hosts.server";
import { readReplies } from "~/lib/rsvp-store.server";

export function meta() {
  return [{ title: "Replies" }];
}

/**
 * The couple's own page: for each evening who has accepted and who has
 * declined, and who has yet to answer (and whether they have opened the
 * site). It only reads the sheet.
 *
 * Only the two of them can open it, with their own email and the page's
 * password: see lib/hosts.server.ts.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const access = await repliesAccess(request);
  if (access.status === "closed") throw new Response(null, { status: 404 });

  // Guests' names: not to be kept by anything between here and the browser.
  const headers = { "Cache-Control": "private, no-store" };
  if (access.status === "locked") {
    // Whether the email is already known decides what the page asks for.
    return data({ status: "locked" as const, askEmail: access.email === null }, { headers });
  }
  return data(await readReplies(), { headers });
}

/** The email and password, entered on the page while it is locked. */
export async function action({ request }: Route.ActionArgs) {
  const access = await repliesAccess(request);
  if (access.status === "closed") throw new Response(null, { status: 404 });
  if (access.status === "open") throw redirect("/replies");

  const form = await request.formData();
  // The email the browser is signed in to the site with, or the one typed.
  const email = access.email ?? form.get("email");
  if (!isHostEmail(email) || !isRepliesPassword(form.get("password"))) {
    // A pause, so that guessing is slow. The answer doesn't say which of the
    // two was wrong.
    await new Promise((done) => setTimeout(done, 700));
    return {
      error: access.email
        ? "That isn’t the password."
        : "That email and password don’t open this page.",
    };
  }
  throw redirect("/replies", {
    headers: { "Set-Cookie": await rememberUnlocked(email) },
  });
}

/** The loader's headers go on the page itself too (not only on its data). */
export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

function Count({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <p className="font-display text-5xl lining-nums leading-none">{n}</p>
      <p className="eyebrow mt-3">{label}</p>
    </div>
  );
}

function Names({ title, names }: { title: string; names: string[] }) {
  if (names.length === 0) return null;
  return (
    <section className="mt-14">
      <h2 className="eyebrow border-b border-hairline pb-3">
        {title} · {names.length}
      </h2>
      <ul className="mt-4 columns-1 gap-x-10 font-description font-light sm:columns-2">
        {names.map((name, i) => (
          <li key={i} className="break-inside-avoid py-1">
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The page before the password has been entered on this browser. */
function Locked({ askEmail }: { askEmail: boolean }) {
  const actionData = useActionData<typeof action>();
  const checking = useNavigation().state !== "idle";
  return (
    <main className="mx-auto max-w-3xl px-6 py-24 text-center">
      <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
        Replies
      </h1>
      <div className="hairline mt-6" />
      <Form method="post" className="mx-auto mt-10 w-[18rem] max-w-full">
        {/* Text stays at least 16px, so iOS Safari doesn't zoom in on focus. */}
        {askEmail && (
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
            placeholder="Email address"
            aria-label="Email address"
            className="field-line field-line-center mb-6 w-full border-0 border-b border-hairline bg-transparent py-2 text-center font-description font-light text-ink placeholder:text-muted focus:outline-none focus:ring-0"
            aria-invalid={actionData?.error ? true : undefined}
            aria-describedby={actionData?.error ? "password-error" : undefined}
          />
        )}
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoCapitalize="none"
          required
          autoFocus={!askEmail}
          placeholder="Password"
          aria-label="Password"
          className="field-line field-line-center w-full border-0 border-b border-hairline bg-transparent py-2 text-center font-description font-light text-ink placeholder:text-muted focus:outline-none focus:ring-0"
          aria-invalid={actionData?.error ? true : undefined}
          aria-describedby={actionData?.error ? "password-error" : undefined}
        />
        {actionData?.error && (
          <p
            id="password-error"
            role="alert"
            className="mt-4 font-description text-[0.9375rem] leading-snug text-accent"
          >
            {actionData.error}
          </p>
        )}
        <button type="submit" disabled={checking} className="btn btn-ghost mt-8 disabled:opacity-70">
          {checking ? "One moment…" : "Open"}
        </button>
      </Form>
    </main>
  );
}

export default function RepliesPage({ loaderData }: Route.ComponentProps) {
  if (loaderData.status === "locked") return <Locked askEmail={loaderData.askEmail} />;
  if (loaderData.status === "error") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
          Replies
        </h1>
        <div className="hairline mt-6" />
        <p className="mt-8 font-description font-light text-muted">
          The guest list couldn&rsquo;t be read just now. Please try again in a
          moment.
        </p>
      </main>
    );
  }

  const { events, waiting } = loaderData.replies;
  const waitingPeople = waiting.reduce((sum, h) => sum + h.names.length, 0);
  // Everyone who has answered has answered for every evening.
  const answered = events[0] ? events[0].accepted.length + events[0].declined.length : 0;
  const invited = answered + waitingPeople;

  return (
    <main className="mx-auto max-w-3xl px-6 py-20 md:py-28">
      <header className="text-center">
        <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
          Replies
        </h1>
        <div className="hairline mt-6" />
        <div className="mt-10 flex flex-wrap justify-center gap-x-12 gap-y-8">
          {events.map((event) => (
            <Count key={event.day} n={event.accepted.length} label={`${event.day} · Coming`} />
          ))}
          <Count n={waitingPeople} label="Yet to answer" />
        </div>
        <p className="mt-8 font-description text-sm font-light text-muted">
          {invited} invited
        </p>
      </header>

      {waiting.length > 0 && (
        <section className="mt-16">
          <h2 className="eyebrow border-b border-hairline pb-3">
            Yet to answer · {waitingPeople}
          </h2>
          <ul className="font-description font-light">
            {waiting.map((household, i) => (
              <li
                key={i}
                className="flex items-baseline justify-between gap-6 border-b border-hairline/50 py-3"
              >
                <span>{household.names.join(", ")}</span>
                <span
                  className={`flex-none text-xs font-medium uppercase tracking-[0.14em] ${household.opened ? "text-muted" : "text-accent"}`}
                >
                  {household.opened ? "Opened the site" : "Not opened yet"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {events.map((event) => (
        <div key={event.day}>
          <Names title={`${event.day} · Accepted`} names={event.accepted} />
          <Names title={`${event.day} · Declined`} names={event.declined} />
        </div>
      ))}

      <p className="mt-20 text-center">
        <a
          href="/"
          className="font-description text-sm font-light text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
        >
          Back to the site
        </a>
      </p>
    </main>
  );
}
