import { venmoQr } from "~/data/venmoQr";
import { venmoHandle } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { FadeIn } from "./FadeIn";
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
      className={BURGUNDY_PANEL}
    >
      <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
        <FadeIn>
          <h3 className="-mx-4 -my-3 px-4 py-3 font-heroInitial text-5xl leading-[1.2] md:text-6xl">
            Your presence
            <br />
            is the gift
          </h3>
        </FadeIn>
        <FadeIn delay={100}>
          <p className="max-w-[48ch] font-description font-light text-muted">
            We don't have a registry, as celebrating with our family and closest friends is the
            greatest gift we could ask for. Should you wish to give something, we'd be grateful for
            a contribution to our honeymoon fund.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-8">
            {/* On a computer (a mouse, not a finger) the link only leads to
                Venmo's website, so there is a code to scan with a phone,
                which opens the app there. Phones and tablets get the link. */}
            {showCode && (
              // Dark on a light tile, whatever the section's colour: a scan
              // code has to be dark on light to be read reliably.
              <div className="hidden w-fit rounded-sm bg-ivory p-3 [@media(hover:hover)_and_(pointer:fine)]:block">
                <svg
                  viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
                  role="img"
                  aria-label="Scan code that opens Venmo on your phone"
                  shapeRendering="crispEdges"
                  className="block h-32 w-32 text-[#1c1c1e]"
                >
                  <path d={venmoQr.path} fill="currentColor" />
                </svg>
              </div>
            )}
            <div>
              <p className="eyebrow">Venmo</p>
              <p className="mt-2 font-display text-3xl">@{venmoHandle}</p>
              <a
                href={venmoUrl}
                target="_blank"
                rel="noreferrer"
                className="eyebrow mt-4 inline-block underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
              >
                Open Venmo
              </a>
            </div>
          </div>
        </FadeIn>
      </div>
    </Section>
  );
}
