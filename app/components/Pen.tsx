import { useState, type CSSProperties } from "react";

/**
 * Script text that is written in by a pen that follows each letter's strokes,
 * instead of simply appearing (the hero names, the RSVP thank-you).
 *
 * The text is drawn in an SVG behind a mask made of pen strokes traced from
 * the script font; the strokes are drawn one after another (`.pen` in
 * app.css), which uncovers the letters in writing order.
 */

/**
 * Units are 1/100 of the text's font size, from the top-left of its box.
 * `text`: [string, x, baseline y, font size]. `strokes`, in writing order:
 * [path, pen width, length, pause before it in ms (the pen lifting)].
 * The strokes only fit the exact `names` they were traced from.
 */
export type PenData = {
  names: string;
  width: number;
  height: number;
  text: [string, number, number, number][];
  strokes: [string, number, number, number][];
};

export type PenTimeline = {
  strokes: { d: string; width: number; dot: boolean; delay: number; duration: number }[];
  /** When the last stroke finishes, in ms. */
  end: number;
};

/** Works out when each stroke is drawn. Times are in ms. */
export function penTimeline(
  pen: PenData,
  {
    start,
    msPerUnit,
    pauseScale,
    dot = 90,
  }: {
    /** Wait before the first stroke. */
    start: number;
    /** Pen speed, per 1/100 em of stroke. */
    msPerUnit: number;
    /** How long the pen-lift pauses in the data last. */
    pauseScale: number;
    /** How long dabbing a dot takes. */
    dot?: number;
  },
): PenTimeline {
  let clock = start;
  const strokes = pen.strokes.map(([d, width, length, pause]) => {
    clock += pause * pauseScale;
    const delay = Math.round(clock);
    // A dot (of an i) has no length to draw along: it is dabbed on instead.
    const isDot = length <= 1;
    clock += isDot ? dot : length * msPerUnit;
    return { d, width, dot: isDot, delay, duration: Math.round(clock) - delay };
  });
  return { strokes, end: Math.round(clock) };
}

/** Room around the text for the flourishes that reach outside its box. */
const BLEED = 100;

/**
 * The written text itself: an SVG that fills its (positioned) parent, which
 * must be the size of the plain text. `id` must be unique on the page.
 */
export function PenSvg({
  id,
  pen,
  timeline,
}: {
  id: string;
  pen: PenData;
  timeline: PenTimeline;
}) {
  // Once the pen has finished, the mask is dropped altogether and the letters
  // are drawn plain. The mask's strokes are animated, and some browsers leave
  // a masked layer half repainted (a letter missing its last strokes); taking
  // the mask away is a change to the page itself, so it always repaints.
  const [done, setDone] = useState(false);
  const box = {
    x: -BLEED,
    y: -BLEED,
    width: pen.width + BLEED * 2,
    height: pen.height + BLEED * 2,
  };
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${pen.width} ${pen.height}`}
      className="pen absolute inset-0 h-full w-full overflow-visible"
    >
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" {...box}>
          <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
            {timeline.strokes.map((stroke, i) => (
              <path
                key={i}
                className={stroke.dot ? "pen-dot" : undefined}
                d={stroke.d}
                pathLength={1}
                strokeWidth={stroke.width}
                style={{
                  animationDelay: `${stroke.delay}ms`,
                  animationDuration: `${stroke.duration}ms`,
                }}
              />
            ))}
          </g>
          {/* Once the pen is done, show everything, whatever the strokes may
              have missed. */}
          <rect
            className="pen-done"
            {...box}
            fill="#fff"
            style={{ animationDelay: `${timeline.end}ms` }}
            onAnimationEnd={() => setDone(true)}
          />
        </mask>
      </defs>
      <g mask={done ? undefined : `url(#${id})`} fill="currentColor">
        {pen.text.map(([text, x, y, size]) => (
          <text key={text} x={x} y={y} fontSize={size}>
            {text}
          </text>
        ))}
      </g>
    </svg>
  );
}

/**
 * A single line of script written in by the pen, sized by its font size like
 * ordinary text. Falls back to plain text if `children` is not the text the
 * strokes were traced from.
 */
export function PenText({
  id,
  pen,
  timeline,
  children,
  className = "",
  style,
}: {
  id: string;
  pen: PenData;
  timeline: PenTimeline;
  children: string;
  className?: string;
  style?: CSSProperties;
}) {
  const fits = pen.names === children;
  return (
    <span
      className={`relative inline-block whitespace-nowrap font-heroInitial font-normal leading-[1.2] ${className}`}
      style={style}
    >
      {/* The plain text stays in place for screen readers and for sizing; it
          is transparent (and casts no shadow) under the written copy. */}
      <span className={fits ? "text-transparent [text-shadow:none]" : undefined}>{children}</span>
      {fits && <PenSvg id={id} pen={pen} timeline={timeline} />}
    </span>
  );
}
