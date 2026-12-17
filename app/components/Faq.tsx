import { useId, useState } from "react";

import { faqs, type Faq as FaqEntry } from "~/data/wedding";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

export function Faq() {
  return (
    <Section id="faq" title="FAQ">
      {/* On the columns the other sections use: a line of words on the left,
          the questions on the right (stacked on phones). The line sits on
          the first question's own line, not level with the rule above it. */}
      <div className="grid gap-x-14 gap-y-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline lg:gap-x-20">
        <FadeIn eager className="reveal-kids">
          <p className="body-text max-w-[34ch] font-description font-light text-muted">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </FadeIn>
        {/* Each question floats in, with the rule above it, as it is reached,
            as a day's events do. */}
        <div>
          {faqs.map((faq) => (
            <FaqItem key={faq.question} faq={faq} />
          ))}
        </div>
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
    <FadeIn className="border-t border-hairline last:border-b">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left"
      >
        <span className="item-title text-balance">{faq.question}</span>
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
          <p className="body-text max-w-[65ch] pb-5 font-description font-light text-muted">
            {keepTogether(faq.answer)}
          </p>
        </div>
      </div>
    </FadeIn>
  );
}
