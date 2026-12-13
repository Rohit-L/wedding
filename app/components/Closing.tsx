import { useEffect, useState, type CSSProperties } from "react";

import { closingPen } from "~/data/closingPen";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";
import { AddToCalendar } from "./AddToCalendar";
import { FadeIn } from "./FadeIn";
import { Monogram } from "./Monogram";
import { PenText, penTimeline } from "./Pen";
import { Roll } from "./Roll";
// The photo's slow push-in (`.closing-photo`).
import "./motion.css";

// The sign-off is written in by hand once it scrolls into view (Pen.tsx).
// Times in ms.
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });
const SIGN_OFF = "See you in Como";

/**
 * The last screen of the home page: a full-screen black-and-white photo with
 * a short sign-off written by the pen, and a line beneath it that counts the
 * days left, reads "Today" on the wedding days and gives thanks afterwards.
 *
 * The photo is Villa Pizzo on the lake, shown in black and white and darkened
 * a little so the light text reads over it.
 *
 * The photo fills the screen. On phones it is cropped at the sides to the
 * villa itself; on wide screens it is pinned to its top edge, so the hillside
 * above the villa is in view and the words sit over that, well clear of the
 * menu bar above and the roof below. Once the screen is in view the photo
 * pushes in very slowly towards the villa, as the opening photo does
 * (`.closing-photo` in motion.css), and the number of days rolls up into
 * place (Roll.tsx).
 */
export function Closing() {
  // The line under the sign-off (lib/countdown.ts). Worked out in the browser
  // once the page is up, as it depends on the guest's own date (the server's
  // render leaves the line out).
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);

  return (
    <section
      id="closing"
      aria-label={SIGN_OFF}
      className="closing relative flex flex-col items-center overflow-hidden bg-[#12110f] px-6 text-center text-ivory"
      // `--closing-after`: when the rule and the countdown follow the pen.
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
        className="closing-photo absolute inset-0 h-full w-full object-cover object-[52%_55%] brightness-[0.72] grayscale"
      />
      {/* Darker over the top half, where the words sit, down to the villa's
          roof; lighter over the villa itself. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.68),rgb(0_0_0/0.52)_46%,rgb(0_0_0/0.25)_66%,rgb(0_0_0/0.45))]"
      />
      {/* iPhone only (see `.ios-edge` in app.css): the photo's bottom edge
          fades into the dark Safari paints under its toolbar at the very end
          of the page. */}
      <div aria-hidden className="ios-edge ios-edge-bottom absolute inset-x-0 bottom-0 h-24" />

      {/* Placed between the menu bar and the villa's roofline, which sits
          lower the wider the screen. At the very end of the page the top of
          this screen is under the menu bar, but on wide screens the section is
          shorter than the window, so its top never reaches the bar. */}
      <FadeIn className="reveal-pen relative mt-[12svh] md:mt-[3svh] xl:mt-[4svh]">
        <p className="text-[clamp(2.25rem,10.5vw,4.75rem)]" aria-hidden>
          <PenText id="closing-pen" pen={closingPen} timeline={PEN}>
            {SIGN_OFF}
          </PenText>
        </p>
        <div aria-hidden className="closing-rule mx-auto mt-4 h-px w-12 bg-ivory/70 md:mt-5" />
        {line && (
          <p className="closing-after mt-3 text-balance text-[0.875rem] uppercase leading-[1.6] tracking-[0.2em] text-ivory [text-shadow:0_1px_2px_rgb(0_0_0/0.7),0_0_16px_rgb(0_0_0/0.6)] md:mt-5 md:text-lg md:tracking-[0.22em]">
            {/* "279 days to go": the number rolls, the words are plain. */}
            <Roll value={/^\d+/.exec(line.text)?.[0] ?? ""} />
            {line.text.replace(/^\d+/, "")}
          </p>
        )}
        {/* Saves the wedding days to the guest's calendar; left out once the
            wedding is over. */}
        <p hidden={line?.over} className="closing-after mt-1 text-[0.75rem] uppercase tracking-[0.2em] text-ivory [text-shadow:0_1px_2px_rgb(0_0_0/0.7),0_0_16px_rgb(0_0_0/0.6)] md:mt-2 md:text-[0.8125rem] md:tracking-[0.24em]">
          {/* Its underline is a drawn line: Safari drops a real underline
              from text that has this shadow. */}
          <AddToCalendar className="relative inline-block py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:bg-ivory/70 after:transition-colors hover:after:bg-ivory" />
        </p>
      </FadeIn>

      {/* The couple's monogram signs the page off at its foot, written in
          when it comes into view. It sits above a phone's browser toolbar.
          Left out where the screen is too short to hold it clear of the
          count (`.closing-monogram` in motion.css). */}
      <FadeIn className="closing-monogram reveal-pen absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] flex justify-center md:bottom-8">
        <Monogram id="closing-monogram" className="text-[1.75rem] text-ivory/85 md:text-[2rem]" />
      </FadeIn>
    </section>
  );
}
