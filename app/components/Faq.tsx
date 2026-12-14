import { useId, useState } from "react";

import { faqs, type Faq as FaqEntry } from "~/data/wedding";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

export function Faq() {
  return (
    <Section id="faq" title="FAQ">
      <div className="grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        {/* Left: stays in view while you read down the questions. */}
        <FadeIn className="reveal-kids md:sticky md:top-28 md:self-start">
          <p className="max-w-[34ch] font-description font-light text-muted">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </FadeIn>
        <FadeIn delay={100}>
          <div className="reveal-kids border-t border-hairline">
            {faqs.map((faq) => (
              <FaqItem key={faq.question} faq={faq} />
            ))}
          </div>
        </FadeIn>
      </div>
    </Section>
  );
}

/**
 * One question that slides open and closed. The answer's height animates via
 * the `.faq-panel` grid-row transition in app.css (a native <details> can't
 * animate its height in every browser), so this is a button + region pair.
 */
function FaqItem({ faq }: { faq: FaqEntry }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonId = `${id}-question`;
  const panelId = `${id}-answer`;

  return (
    <div className="border-b border-hairline">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left"
      >
        <span className="text-balance font-display text-xl md:text-2xl">{faq.question}</span>
        <span
          aria-hidden
          className={`text-2xl font-light leading-none text-accent transition-transform duration-300 ease-out ${
            open ? "rotate-45" : ""
          }`}
        >
          +
        </span>
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className={`faq-panel ${open ? "is-open" : ""}`}
      >
        <div className="faq-panel-inner">
          <p className="max-w-[65ch] pb-5 font-description font-light text-muted">
            {keepTogether(faq.answer)}
          </p>
        </div>
      </div>
    </div>
  );
}
