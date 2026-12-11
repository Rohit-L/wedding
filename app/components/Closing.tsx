import { useEffect, useState, type CSSProperties } from "react";

import { closingPen } from "~/data/closingPen";
import { wedding } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { Monogram, MONOGRAM_MS } from "./Monogram";
import { PenText, penTimeline } from "./Pen";

// The sign-off is written in by hand once it scrolls into view (Pen.tsx).
// Times in ms.
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });
const SIGN_OFF = "See you in Como";

/** The wedding year in Roman numerals, e.g. MMXXVII. */
function roman(n: number) {
  const parts: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  for (const [value, letters] of parts) {
    while (n >= value) {
      out += letters;
      n -= value;
    }
  }
  return out;
}
const YEAR = roman(Number(wedding.dateISO.slice(0, 4)));

/**
 * The last screen of the home page: a full-screen black-and-white photo with
 * a short sign-off written by the pen, and the date beneath it.
 *
 * The photo is Villa Pizzo on the lake, shown in black and white and darkened
 * a little so the light text reads over it.
 *
 * The photo fills the screen and stays still. On phones it is cropped at the
 * sides to the villa itself; on wide screens it is pinned to its top edge, so
 * the hillside above the villa is in view and the words sit over that, well
 * clear of the menu bar above and the roof below.
 */
export function Closing() {
  // Whole days until the first day's festivities. Worked out in the browser
  // once the page is up, as it depends on today's date (the server's render
  // leaves the line out).
  const [daysToGo, setDaysToGo] = useState<number | null>(null);
  useEffect(() => {
    setDaysToGo(Math.ceil((Date.parse(wedding.dateISO) - Date.now()) / 86_400_000));
  }, []);

  return (
    <section
      id="closing"
      aria-label={SIGN_OFF}
      className="closing relative flex flex-col items-center overflow-hidden bg-[#12110f] px-6 text-center text-ivory"
      // `--closing-after`: when the rule and the date follow the pen.
      style={
        {
          textShadow: "0 2px 20px rgb(0 0 0 / 35%)",
          "--closing-after": `${PEN.end - 250}ms`,
        } as CSSProperties
      }
    >
      <img
        src="/images/villa_pizzo.jpeg"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[52%_0%] brightness-[0.72] grayscale"
      />
      {/* Darker towards the top, where the words sit. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-black/45"
      />
      {/* iPhone only (see `.ios-edge` in app.css): the photo's bottom edge
          fades into the dark Safari paints under its toolbar at the very end
          of the page. */}
      <div aria-hidden className="ios-edge ios-edge-bottom absolute inset-x-0 bottom-0 h-24" />

      {/* Placed between the menu bar and the villa's roofline, which sits
          lower the wider the screen. At the very end of the page the top of
          this screen is under the menu bar, so on wide screens the words
          never start less than 7rem down. */}
      <FadeIn className="reveal-pen relative mt-[12svh] md:mt-[max(7rem,14svh)] xl:mt-[max(7.5rem,18svh)]">
        <p className="text-[clamp(2.25rem,10.5vw,4.75rem)]" aria-hidden>
          <PenText id="closing-pen" pen={closingPen} timeline={PEN}>
            {SIGN_OFF}
          </PenText>
        </p>
        <div aria-hidden className="closing-rule mx-auto mt-4 h-px w-12 bg-ivory/70 md:mt-5" />
        <p className="closing-after mt-4 flex flex-col items-center text-[0.75rem] uppercase leading-[1.6] md:mt-5 tracking-[0.2em] text-ivory/90 md:block md:text-base md:tracking-[0.22em]">
          <span>{wedding.dateLong}</span>
          <span aria-hidden className="hidden md:inline">
            {" "}
            |{" "}
          </span>
          <span>{wedding.city}</span>
        </p>
        {daysToGo !== null && daysToGo > 0 && (
          <p className="closing-after mt-4 text-[0.6875rem] uppercase tracking-[0.26em] text-ivory/70">
            {daysToGo} {daysToGo === 1 ? "day" : "days"} to go
          </p>
        )}
      </FadeIn>

      {/* The couple's monogram and the year in Roman numerals sign the page
          off at its foot, written in when they come into view. They sit above
          a phone's browser toolbar. */}
      <FadeIn className="reveal-pen absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] flex justify-center md:bottom-8">
        {/* The year follows once the monogram is written. */}
        <div
          className="flex flex-col items-center"
          style={{ "--closing-after": `${MONOGRAM_MS}ms` } as CSSProperties}
        >
          <Monogram id="closing-monogram" className="text-[1.75rem] text-ivory/85 md:text-[2rem]" />
          <p className="closing-after mt-2 text-[0.625rem] tracking-[0.34em] text-ivory/70">
            {YEAR}
          </p>
        </div>
      </FadeIn>
    </section>
  );
}
