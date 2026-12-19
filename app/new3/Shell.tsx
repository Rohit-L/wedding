import type { ReactNode } from "react";

import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";

/**
 * A section, as on the home page: its name centred in capitals, the short
 * rule under it drawing out from its centre, an optional intro arriving a
 * line at a time, an optional second line (`note`), then what it holds. It
 * differs from the home page's in its width and in the size of the intro
 * (new3.css).
 */
export function Shell({
  id,
  title,
  intro,
  note,
  children,
  className = "",
}: {
  id: string;
  title: string;
  intro?: string;
  note?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`n3-section ${className}`}>
      <div className="n3-wrap">
        <FadeIn className="reveal-seq text-center">
          <h2 className="n3-title">{title}</h2>
          <div className="hairline mt-6" />
          {intro && (
            <RiseLines
              text={intro}
              className="n3-intro mt-7 font-description font-light text-muted"
            />
          )}
        </FadeIn>
        {note && (
          <FadeIn className="reveal-seq mt-5 text-center">
            <RiseLines text={note} className="n3-intro font-description font-light" />
          </FadeIn>
        )}
        <div className="n3-body">{children}</div>
      </div>
    </section>
  );
}
