import { useMemo } from "react";

import { monogramR, monogramS } from "~/data/monogramPen";
import { PenSvg, penTimeline } from "./Pen";

// The S is written first, then the R. Times in ms.
const PACE = { msPerUnit: 0.85, pauseScale: 0.4 };
function timelines(wait: number) {
  const s = penTimeline(monogramS, { start: 200 + wait, ...PACE });
  const r = penTimeline(monogramR, { start: s.end + 180, ...PACE });
  return { s, r };
}
const NO_WAIT = timelines(0);

/** When the monogram has finished being written (with no `wait`), in ms. */
export const MONOGRAM_MS = NO_WAIT.r.end;

/**
 * The couple's monogram: a script S with an R set below and to the right of
 * it, written in by the pen (Pen.tsx). It is sized by its font size, like
 * text: 2.4em wide and 2em tall. `id` must be unique on the page; `wait` (ms)
 * holds the pen back, for when something else should arrive first.
 */
export function Monogram({
  id,
  className = "",
  wait = 0,
}: {
  id: string;
  className?: string;
  wait?: number;
}) {
  const pen = useMemo(() => (wait ? timelines(wait) : NO_WAIT), [wait]);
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
      <PenSvg id={`${id}-s`} pen={monogramS} timeline={pen.s} />
      <PenSvg id={`${id}-r`} pen={monogramR} timeline={pen.r} />
    </span>
  );
}
