import type { CSSProperties } from "react";

// The rolling digits' styles (`.roll`).
import "./motion.css";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A number whose digits roll up into place, once, when the block around it is
 * revealed (`.roll` in motion.css; the block is a `.reveal`, as FadeIn makes).
 * Each digit is a strip of 0–9 behind a window one digit tall, which starts
 * at 0 and slides to its digit. Each window is exactly as wide as the digit
 * it ends on, so once the number has arrived it is spaced like plain text.
 * Screen readers get the plain number.
 */
export function Roll({ value }: { value: string }) {
  if (!/^\d+$/.test(value)) return <>{value}</>;
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="roll">
        {value.split("").map((digit, i) => (
          <span
            key={i}
            className="roll-digit"
            style={{ "--digit": digit, "--place": value.length - 1 - i } as CSSProperties}
          >
            {/* Holds the window open to its digit's own width. */}
            <span className="invisible">{digit}</span>
            <span className="roll-strip">
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
