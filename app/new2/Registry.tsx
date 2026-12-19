import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";
import { venmoQr } from "~/data/venmoQr";
import { venmoHandle } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";

import { CenterShell } from "./Shell";

/** Pre-filled description on the Venmo payment screen (guests can edit it). */
const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

/**
 * The Registry, centred on the burgundy: the line in script, the words under
 * it, then the way to give. On a computer there is a code to scan with a
 * phone and a quiet link; phones and tablets get a button (as on the home
 * page).
 */
export function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts). If
  // the link has changed since, the card keeps to the button everywhere.
  const showCode = venmoQr.url === venmoUrl;

  return (
    <CenterShell id="registry" title="Registry" className={BURGUNDY_PANEL}>
      <FadeIn eager className="reveal-kids text-center">
        <h3 className="n2-statement">Your presence is the gift</h3>
        <RiseLines
          text="We don't have a registry, as celebrating with our family and closest friends is the greatest gift we could ask for. Should you wish to give something, we'd be grateful for a contribution to our honeymoon fund."
          className="body-text mx-auto mt-8 max-w-[52ch] font-description font-light text-muted"
        />
        <div className="after-lines mt-10 flex flex-wrap items-center justify-center gap-8 text-left">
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
          <div className="text-center [@media(hover:hover)_and_(pointer:fine)]:text-left">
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
            <div>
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
        </div>
      </FadeIn>
    </CenterShell>
  );
}
