/*
 * Part of /new9: the home page's Registry section as it stood at commit 9db92e8 (the
 * morning of 14 December 2026), kept so that version can be set beside the
 * home page as it is now. Only what has changed on the home page since is
 * copied here; the rest of /new9 is the home page's own parts
 * (app/new9/Page.tsx).
 */

import { venmoQr } from "~/data/venmoQr";
import { venmoHandle } from "~/data/wedding";
import { FadeIn } from "~/components/FadeIn";
import { Section } from "./Section";

/** Pre-filled description on the Venmo payment screen (guests can edit it). */
const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

export function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts). If
  // the link has changed since, the card keeps to the button everywhere.
  const showCode = venmoQr.url === venmoUrl;

  return (
    <Section
      id="registry"
      title="Registry"
      intro="We don't have a registry, as celebrating with our family and closest friends is the greatest gift we could ask for. Should you wish to give something, we'd be grateful for a contribution to our honeymoon fund."
    >
      <FadeIn className="mx-auto max-w-md">
        <div className="rounded-sm border border-hairline p-10 text-center">
          <h3 className="font-display text-2xl">Venmo</h3>
          <p className="mt-3 text-muted">@{venmoHandle}</p>
          {/* On a computer (a mouse, not a finger) the link only leads to
              Venmo's website, so the card shows a code to scan with a phone,
              which opens the app there, and keeps the link as a quiet line
              under it. Phones and tablets get the button alone. */}
          {showCode && (
            <div className="mt-7 hidden [@media(hover:hover)_and_(pointer:fine)]:block">
              <svg
                viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
                role="img"
                aria-label="Scan code that opens Venmo on your phone"
                shapeRendering="crispEdges"
                className="mx-auto h-36 w-36 text-ink"
              >
                <path d={venmoQr.path} fill="currentColor" />
              </svg>
              <p className="eyebrow mt-5">Scan with your phone</p>
              <a
                href={venmoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block font-description text-sm font-light text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
              >
                or open Venmo here
              </a>
            </div>
          )}
          <a
            href={venmoUrl}
            target="_blank"
            rel="noreferrer"
            className={`btn btn-ghost mt-6 ${
              showCode ? "[@media(hover:hover)_and_(pointer:fine)]:hidden" : ""
            }`}
          >
            Open Venmo
          </a>
        </div>
      </FadeIn>
    </Section>
  );
}
