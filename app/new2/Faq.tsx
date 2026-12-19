import { FadeIn } from "~/components/FadeIn";
import { faqs } from "~/data/wedding";
import { keepTogether } from "~/lib/typography";

import { Shell } from "./Shell";

/**
 * The FAQ with every answer in view: nothing to open. Two abreast from a
 * tablet up, one under another on a phone, a rule between.
 */
export function Faq() {
  return (
    <Shell
      id="faq"
      title="FAQ"
      intro="Still have a question? Reach out to us any time — we're happy to help."
    >
      <div className="n2-faq">
        {faqs.map((faq) => (
          <FadeIn key={faq.question} className="n2-qa">
            <h3 className="item-title text-balance">{faq.question}</h3>
            <p className="body-text mt-3 max-w-[58ch] font-description font-light text-muted">
              {keepTogether(faq.answer)}
            </p>
          </FadeIn>
        ))}
      </div>
    </Shell>
  );
}
