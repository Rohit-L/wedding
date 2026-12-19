import type { ReactNode } from "react";

import { FadeIn } from "./FadeIn";
import { RiseLines } from "./RiseLines";

/**
 * A section of the home page: its name centred in capitals, the short rule
 * under it drawing out from its centre, an optional intro arriving a line at
 * a time, an optional second line (`note`, for a request that should not be
 * lost at the end of the intro), then what it holds, on the page's width
 * (`.page-wrap`, `.section-title`, `.section-intro` in app.css).
 */
export function Section({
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
    <section id={id} className={`py-24 sm:py-28 md:py-36 ${className}`}>
      <div className="page-wrap">
        <FadeIn className="reveal-seq text-center">
          <h2 className="section-title">{title}</h2>
          <div className="hairline mt-6" />
          {intro && (
            <RiseLines
              text={intro}
              className="section-intro mt-6 font-description font-light text-muted"
            />
          )}
          {/* It arrives after the intro's last line (`.section-note` in
              app.css), and keeps its own count of lines to itself, so the
              wait is measured by the intro's. */}
          {note && (
            <RiseLines
              text={note}
              countAs="--note-lines"
              className="section-intro section-note mt-5 font-description font-light"
            />
          )}
        </FadeIn>
        <div className="mt-14 md:mt-16">{children}</div>
      </div>
    </section>
  );
}
