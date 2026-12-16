import { venmoQr } from "~/data/venmoQr";
import { venmoHandle } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";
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
      {/* Laid out as a day is in Events and a part is in Logistics: the
          script heading on the left, the words and the way to give on the
          right (stacked on phones). The two start on the same line and are
          revealed as soon as that line is on screen (eager), so they arrive
          together. */}
      <div className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline lg:gap-x-20">
        <FadeIn eager className="reveal-kids">
          <h3 className="-mx-4 -my-3 px-4 py-3 script-title leading-[1.2]">
            Your presence
            <br />
            is the gift
          </h3>
        </FadeIn>
        <FadeIn eager className="reveal-kids">
          {/* The note arrives a line at a time; the rest waits for its last line. */}
          <RiseLines
            text="We don't have a registry, as celebrating with our family and closest friends is the greatest gift we could ask for. Should you wish to give something, we'd be grateful for a contribution to our honeymoon fund."
            className="body-text max-w-[48ch] font-description font-light text-muted"
          />
          <div className="after-lines mt-8 flex flex-wrap items-center gap-8">
            {/* On a computer (a mouse, not a finger) the link only leads to
                Venmo's website, so there is a code to scan with a phone,
                which opens the app there, and the link is a quiet line.
                Phones and tablets get a button. */}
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
              <p className="item-title mt-2">@{venmoHandle}</p>
              {showCode && (
                <a
                  href={venmoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="eyebrow mt-4 hidden underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink [@media(hover:hover)_and_(pointer:fine)]:inline-block"
                >
                  Open Venmo
                </a>
              )}
              <a
                href={venmoUrl}
                target="_blank"
                rel="noreferrer"
                className={`btn btn-ghost mt-5 ${
                  showCode ? "[@media(hover:hover)_and_(pointer:fine)]:hidden" : ""
                }`}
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
