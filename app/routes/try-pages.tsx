import { data, Link } from "react-router";

import type { Route } from "./+types/try-pages";

import { Closing } from "~/components/Closing";
import { DressCode } from "~/components/DressCode";
import { Faq } from "~/components/Faq";
import { Hero } from "~/components/Hero";
import { OurStory } from "~/components/OurStory";
import { Registry } from "~/components/Registry";
import { Rsvp } from "~/components/Rsvp";
import { Schedule } from "~/components/Schedule";
import { SiteNav } from "~/components/SiteNav";
import { Travel } from "~/components/Travel";
import { openingPhotoLayers } from "~/data/openingPhotoPreview";
import { heroImage } from "~/data/wedding";
import { requireGuestForPage } from "~/lib/auth.server";

// Everything that makes this layout what it is.
import "./try-layouts.css";

/*
 * A LAYOUT BEING TRIED, at /try/pages, to compare with the home page. It is
 * not linked from anywhere, and the home page is untouched.
 *
 * "Separate pages": the home page is only the invitation (the opening photo,
 * the names, and a short list of where to go), and each subject has a page
 * of its own. Every other page opens with a band of the same photo, and the
 * browser carries the photo from one page to the next where it can (a view
 * transition: the full-screen photo draws up into the band, and back). The
 * sections are the home page's own, so anything changed there shows here.
 */

const BASE = "/try/pages";
const PAGES = [
  { slug: "weekend", label: "The Weekend" },
  { slug: "travel", label: "Travel" },
  { slug: "rsvp", label: "RSVP" },
  { slug: "story", label: "Our Story" },
  { slug: "faq", label: "FAQ" },
] as const;
type Slug = (typeof PAGES)[number]["slug"];

const to = (slug?: Slug) => (slug ? `${BASE}/${slug}` : BASE);
/** The menu: the invitation first, then each page. */
const MENU = [{ to: to(), label: "Invitation" }, ...PAGES.map((p) => ({ to: to(p.slug), label: p.label }))];

export async function loader({ request, params }: Route.LoaderArgs) {
  if (params.page && !PAGES.some((p) => p.slug === params.page)) {
    throw data(null, { status: 404 });
  }
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export function meta() {
  return [{ title: "Separate pages (a layout being tried)" }];
}

/** The band of the opening photo that heads every page but the invitation.
 *  It is `#top`, so the menu bar treats it as it does the opening photo:
 *  clear over it, the plain bar below it. */
function PhotoBand() {
  return (
    <section
      id="top"
      aria-hidden
      className="try-band relative z-0 overflow-hidden"
      style={{ backgroundColor: "#33312b" }}
    >
      <div
        className="try-band-photo absolute inset-0 -z-20 bg-cover bg-[position:49%_24%]"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="absolute inset-0 -z-10 bg-black/45" />
      <div className="ios-edge ios-edge-top absolute inset-x-0 top-0 -z-10 h-24" />
    </section>
  );
}

/** Where to go from the invitation: each page, by name. */
function Contents() {
  return (
    <nav aria-label="Pages" className="px-6 py-24 md:py-32">
      <ul className="mx-auto max-w-xl divide-y divide-hairline border-y border-hairline text-center">
        {PAGES.map((page) => (
          <li key={page.slug}>
            <Link
              to={to(page.slug)}
              viewTransition
              className="block py-7 font-display text-[clamp(1.375rem,3vw,2rem)] font-medium uppercase tracking-[0.14em] transition-colors hover:text-accent"
            >
              {page.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** At the foot of a page: on to the next one (and from the last, back). */
function Onward({ from }: { from: Slug }) {
  const next = PAGES[PAGES.findIndex((p) => p.slug === from) + 1];
  return (
    <nav aria-label="Next page" className="border-t border-hairline px-6 py-20 text-center">
      <p className="eyebrow">{next ? "Next" : "Back to"}</p>
      <Link
        to={to(next?.slug)}
        viewTransition
        className="mt-4 inline-block font-display text-[clamp(1.375rem,3vw,2rem)] font-medium uppercase tracking-[0.14em] transition-colors hover:text-accent"
      >
        {next ? next.label : "The Invitation"}
      </Link>
    </nav>
  );
}

export default function TryPages({ loaderData, params }: Route.ComponentProps) {
  const { showRegistry } = loaderData;
  const page = params.page as Slug | undefined;
  return (
    <div className="try-pages">
      <SiteNav showRegistry={showRegistry} home pages={MENU} />
      {/* A new <main> for each page, so each starts afresh. */}
      <main id="main" key={page ?? "invitation"}>
        {!page ? (
          <>
            <Hero />
            <Contents />
            <Closing />
          </>
        ) : (
          <>
            <PhotoBand />
            {page === "weekend" && (
              <>
                <Schedule />
                <DressCode />
              </>
            )}
            {page === "travel" && <Travel />}
            {page === "rsvp" && (
              <>
                <Rsvp light={!showRegistry} />
                {showRegistry && <Registry />}
              </>
            )}
            {page === "story" && <OurStory refined />}
            {page === "faq" && <Faq />}
            <Onward from={page} />
          </>
        )}
      </main>
    </div>
  );
}
