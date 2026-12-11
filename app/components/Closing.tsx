import type { CSSProperties } from "react";

import { closingPen } from "~/data/closingPen";
import { wedding } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { Monogram } from "./Monogram";
import { PenText, penTimeline } from "./Pen";

// The sign-off is written in by hand once it scrolls into view (Pen.tsx).
// Times in ms.
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });
const SIGN_OFF = "See you in Como";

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
      </FadeIn>

      {/* The couple's monogram signs the page off at its foot, written in
          when it comes into view. It sits above a phone's browser toolbar. */}
      <FadeIn className="reveal-pen absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] flex justify-center md:bottom-10">
        <Monogram id="closing-monogram" className="text-[1.75rem] text-ivory/85 md:text-[2rem]" />
      </FadeIn>
    </section>
  );
}
