import type { ReactNode } from "react";

import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";

/**
 * The head of a part of the page that informs: its name on the left, a large
 * line of words on the right (under the name on a phone), an optional smaller
 * note under that, and one rule across the page that draws itself in. The
 * pieces arrive in order, the words a line at a time (`.reveal-seq` in
 * app.css, `.n2-head` in new2.css).
 */
export function Head({
  title,
  intro,
  note,
}: {
  title: string;
  intro?: string;
  note?: string;
}) {
  return (
    <FadeIn className="reveal-seq n2-head">
      <h2 className="n2-title">{title}</h2>
      {intro && <RiseLines text={intro} className="n2-lede" />}
      {note && (
        <RiseLines
          text={note}
          className="n2-note body-text font-description font-light text-muted"
        />
      )}
      <div aria-hidden className="n2-rule" />
    </FadeIn>
  );
}

/**
 * A part of the page that informs: the head above, then what it holds, on
 * the page's width.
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
    <section id={id} className={`n2-section ${className}`}>
      <div className="n2-wrap">
        <Head title={title} intro={intro} note={note} />
        <div className="n2-body">{children}</div>
      </div>
    </section>
  );
}

/**
 * A centred part (RSVP, Registry): the name, the short rule under it drawing
 * out from its centre, and the words under that, as on the home page, with
 * the words in the large serif.
 */
export function CenterShell({
  id,
  title,
  intro,
  children,
  className = "",
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`n2-section ${className}`}>
      <div className="n2-wrap">
        <FadeIn className="reveal-seq n2-head-center">
          <h2 className="n2-title">{title}</h2>
          <div className="hairline mt-6" />
          {intro && <RiseLines text={intro} className="n2-lede" />}
        </FadeIn>
        <div className="n2-body">{children}</div>
      </div>
    </section>
  );
}
