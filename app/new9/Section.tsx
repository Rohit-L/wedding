/*
 * Part of /new9: the home page's section shell as it stood at commit 9db92e8 (the
 * morning of 14 December 2026), kept so that version can be set beside the
 * home page as it is now. Only what has changed on the home page since is
 * copied here; the rest of /new9 is the home page's own parts
 * (app/new9/Page.tsx).
 */

import type { ReactNode } from "react";
import { FadeIn } from "~/components/FadeIn";
import { RiseLines } from "~/components/RiseLines";

/**
 * Standard section shell: an optional uppercase eyebrow, a display-font title, a
 * short accent hairline, an optional intro, then the section body. The header
 * is centered and revealed on scroll, piece by piece (`.reveal-seq` in app.css);
 * an intro given as plain text arrives a line at a time (RiseLines.tsx).
 */
export function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
  className = "",
  divider = true,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Show the short accent line under the title. */
  divider?: boolean;
}) {
  const introClass = `mx-auto max-w-[60ch] font-description font-light text-muted ${divider ? "mt-6" : "mt-8"}`;
  return (
    <section
      id={id}
      className={`px-6 py-24 sm:py-28 md:py-36 ${className}`}
    >
      <div className="mx-auto max-w-5xl">
        <FadeIn className="reveal-seq text-center">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 className={`font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em] ${eyebrow ? "mt-4" : ""}`}>
            {title}
          </h2>
          {divider && <div className="hairline mt-6" />}
          {intro &&
            (typeof intro === "string" ? (
              <RiseLines text={intro} className={introClass} />
            ) : (
              <p className={introClass}>{intro}</p>
            ))}
        </FadeIn>
        <div className="mt-14 md:mt-16">{children}</div>
      </div>
    </section>
  );
}
