import { Fragment, useEffect, useRef } from "react";

import { keepTogether } from "~/lib/typography";

/**
 * A paragraph that arrives one line at a time once its block is revealed:
 * each line rises and fades in a moment after the one above (`.rise-word` in
 * app.css). The browser decides where the lines break, so each word is told
 * which line it has landed on (`--line`) whenever that could have changed.
 *
 * A date or a time in the text stays on one line (keepTogether): it counts as
 * a single word here.
 *
 * Screen readers get the sentence whole; the word-by-word copy is hidden
 * from them.
 */
export function RiseLines({
  text,
  className = "",
  countAs = "--rise-lines",
}: {
  text: string;
  className?: string;
  /** The name under which the block around is told how many lines there are. */
  countAs?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const number = () => {
      let line = -1;
      let top: number | null = null;
      for (const word of box.children as HTMLCollectionOf<HTMLElement>) {
        if (top === null || word.offsetTop > top + 2) {
          line += 1;
          top = word.offsetTop;
        }
        word.style.setProperty("--line", String(line));
      }
      // The block around the paragraph is told how many lines there are, for
      // anything in it that should wait for the last of them (`.after-lines`
      // in app.css).
      box.parentElement?.parentElement?.style.setProperty(countAs, String(line + 1));
    };
    number();
    // Watch the paragraph: the span is inline, and an inline box reports no
    // size, so watching it would never notice the lines breaking differently.
    const observer = new ResizeObserver(number);
    observer.observe(box.parentElement ?? box);
    // Lines can break differently once the web font is in.
    document.fonts?.ready.then(number);
    return () => observer.disconnect();
  }, [text, countAs]);

  // Split at ordinary spaces only: the spaces keepTogether puts inside a date
  // are ones a line may not break at, and `\s` would split there too.
  const words = keepTogether(text).split(/[ \t\n\r]+/).filter(Boolean);
  return (
    <p className={`rise-lines ${className}`}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className="rise-word">{word}</span>
          </Fragment>
        ))}
      </span>
    </p>
  );
}
