/*
 * Part of /new9: the home page's FAQ as it stood at commit 9db92e8 (the
 * morning of 14 December 2026), kept so that version can be set beside the
 * home page as it is now. Only what has changed on the home page since is
 * copied here; the rest of /new9 is the home page's own parts
 * (app/new9/Page.tsx).
 */

import { useId, useState } from "react";

import { faqs, type Faq as FaqEntry } from "~/data/wedding";
import { keepTogether } from "~/lib/typography";
import { FadeIn } from "~/components/FadeIn";
import { Section } from "./Section";

export function Faq() {
  return (
    <Section
      id="faq"
      title="FAQ"
      intro="Still have a question? Reach out to us any time — we're happy to help."
    >
      <FadeIn className="mx-auto max-w-3xl">
        <div className="reveal-kids border-t border-hairline">
          {faqs.map((faq) => (
            <FaqItem key={faq.question} faq={faq} />
          ))}
        </div>
      </FadeIn>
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
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left"
      >
        <span className="text-balance font-medium">{faq.question}</span>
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
