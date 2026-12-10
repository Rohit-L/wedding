import { venmoHandle } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

/** Pre-filled description on the Venmo payment screen (guests can edit it). */
const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

export function Registry() {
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
          <a
            href={`https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost mt-6"
          >
            Open Venmo
          </a>
        </div>
      </FadeIn>
    </Section>
  );
}
