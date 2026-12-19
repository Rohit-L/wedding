import { data, redirect } from "react-router";

import type { Route } from "./+types/replies";
import { isHost, isHostsKey, rememberHost } from "~/lib/hosts.server";
import { readReplies } from "~/lib/rsvp-store.server";

export function meta() {
  return [{ title: "Replies" }];
}

/**
 * The couple's own page: for each evening who has accepted and who has
 * declined, and who has yet to answer (and whether they have opened the
 * site). It only reads the sheet.
 *
 * Nobody else can open it: see lib/hosts.server.ts. To anyone without the
 * couple's link this address is "not found", like any that doesn't exist.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const key = new URL(request.url).searchParams.get("k");
  if (key !== null) {
    if (!isHostsKey(key)) throw new Response(null, { status: 404 });
    // The link is only needed once: the page is then at plain /replies.
    throw redirect("/replies", {
      headers: { "Set-Cookie": await rememberHost() },
    });
  }
  if (!(await isHost(request))) throw new Response(null, { status: 404 });

  const result = await readReplies();
  return data(result, {
    // Guests' names: not to be kept by anything between here and the browser.
    headers: { "Cache-Control": "private, no-store" },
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

export default function RepliesPage({ loaderData }: Route.ComponentProps) {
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
