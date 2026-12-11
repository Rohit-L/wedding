import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * Marks an element `is-visible` the first time it scrolls into view, for the
 * `.reveal` styles in app.css (the element carries the `reveal` class
 * itself). Respects `prefers-reduced-motion`.
 *
 * Normally an eighth of the element has to be on screen. `eager` reveals it
 * as soon as any of it is: for blocks that can be several screens tall (the
 * RSVP form), an eighth of which may never fit on screen at once.
 *
 * `mark` puts the class on another element instead (and `as` names it), for
 * an element whose own class list React rewrites as it re-renders.
 */
export function useReveal(
  ref: RefObject<HTMLElement | null>,
  {
    eager = false,
    mark,
    as = "is-visible",
  }: { eager?: boolean; mark?: (el: HTMLElement) => HTMLElement | null; as?: string } = {},
) {
  useEffect(() => {
    const el = ref.current;
    const marked = el && mark ? mark(el) : el;
    if (!el || !marked) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      marked.classList.add(as);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            marked.classList.add(as);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: eager ? 0 : 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
    // `mark` is a fixed lookup, not something that changes between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, eager, as]);
}

/**
 * Wraps content in a scroll-reveal container. The element starts hidden
 * (see `.reveal` in app.css) and fades up when it enters the viewport.
 * Respects `prefers-reduced-motion` and stays visible without JS.
 */
export function FadeIn({
  children,
  className = "",
  delay = 0,
  eager = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Reveal as soon as any of it is on screen (see `useReveal`). */
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, { eager });

  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
