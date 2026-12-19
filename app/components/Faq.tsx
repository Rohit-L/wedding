import { useId, useState } from "react";

import { FadeIn } from "./FadeIn";
import { faqs, type Faq as FaqEntry } from "~/data/wedding";
import { keepTogether } from "~/lib/typography";

import { Section } from "./Section";

/**
 * The FAQ: a line of words on the left, the questions on the right (stacked
 * on phones), each opening to its answer.
 */
export function Faq() {
  return (
    <Section id="faq" title="FAQ">
      <div className="two-cols !gap-y-10 md:items-baseline">
        <FadeIn eager className="reveal-kids">
          <p className="body-text max-w-[30ch] font-description font-light text-muted">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </FadeIn>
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
 * One question that slides open and closed. The answer's height animates
 * via the `.faq-panel` grid-row transition in app.css (a native <details>
 * can't animate its height in every browser), so this is a button + region
 * pair.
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
