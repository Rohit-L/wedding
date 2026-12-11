import { monogramR, monogramS } from "~/data/monogramPen";
import { PenSvg, penTimeline } from "./Pen";

// The S is written first, then the R. Times in ms.
const PACE = { msPerUnit: 0.85, pauseScale: 0.4 };
const PEN_S = penTimeline(monogramS, { start: 200, ...PACE });
const PEN_R = penTimeline(monogramR, { start: PEN_S.end + 180, ...PACE });

/** When the monogram has finished being written, in ms. */
export const MONOGRAM_MS = PEN_R.end;

/**
 * The couple's monogram: a script S with an R set below and to the right of
 * it, written in by the pen (Pen.tsx). It is sized by its font size, like
 * text: 2.4em wide and 2em tall. `id` must be unique on the page.
 */
export function Monogram({ id, className = "" }: { id: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label="S and R"
      className={`relative inline-block font-heroInitial font-normal ${className}`}
      style={{
        width: `${monogramS.width / 100}em`,
        height: `${monogramS.height / 100}em`,
      }}
    >
      <PenSvg id={`${id}-s`} pen={monogramS} timeline={PEN_S} />
      <PenSvg id={`${id}-r`} pen={monogramR} timeline={PEN_R} />
    </span>
  );
}
