import { useLayoutEffect, useRef, useState } from "react";
import { couple, heroImage, wedding } from "~/data/wedding";

export function Hero() {
  const nameRef = useRef<HTMLHeadingElement>(null);
  const dateRef = useRef<HTMLParagraphElement>(null);
  const [dateFontSize, setDateFontSize] = useState<number | null>(null);

  // Keep the date/location line's rendered width proportional to the names'
  // width: measure how much width the date text produces per pixel of
  // font-size, then solve for the font-size that makes it a fraction of the
  // names' width.
  const DATE_TO_NAME_WIDTH_RATIO = 0.75;
  const MIN_DATE_FONT_SIZE_PX = 11;
  const MAX_DATE_FONT_SIZE_PX = 32;

  useLayoutEffect(() => {
    const nameEl = nameRef.current;
    const dateEl = dateRef.current;
    if (!nameEl || !dateEl) return;

    const applyScale = () => {
      const currentFontSize = parseFloat(getComputedStyle(dateEl).fontSize);
      const currentWidth = dateEl.getBoundingClientRect().width;
      if (!currentFontSize || !currentWidth) return;
      const widthPerFontSize = currentWidth / currentFontSize;
      const nameWidth = nameEl.getBoundingClientRect().width;
      const targetSize = (nameWidth * DATE_TO_NAME_WIDTH_RATIO) / widthPerFontSize;
      setDateFontSize(
        Math.min(Math.max(targetSize, MIN_DATE_FONT_SIZE_PX), MAX_DATE_FONT_SIZE_PX),
      );
    };

    applyScale();

    const observer = new ResizeObserver(applyScale);
    observer.observe(nameEl);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="top"
      className="relative z-0 flex min-h-screen flex-col items-center overflow-hidden px-6 pb-20 pt-28 text-center text-ivory"
      style={{ textShadow: "0 2px 20px rgb(0 0 0 / 35%)" }}
    >
      {/* Full-bleed photo. The gradient is a second background layer, so it
          shows through as an elegant placeholder until heroImage is set. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-cover bg-[position:44%_center]"
        style={{
          backgroundImage: `${heroImage ? `url(${JSON.stringify(heroImage)}), ` : ""}linear-gradient(160deg, #6b6558, #33312b)`,
        }}
      />
      {/* Darkening scrim so light text stays legible over any photo. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/40" />

      {/* Names and date sit together in the remaining space between the top
          padding and the scroll cue, so they land in the true vertical
          middle as one group. */}
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        <h1
          ref={nameRef}
          className="font-heroInitial whitespace-nowrap text-center text-[clamp(2rem,12vw,10rem)] font-normal leading-[1.2] tracking-[0em]"
        >
          {couple.partnerOne} <span className="text-[0.7em]">&amp;</span> {couple.partnerTwo}
        </h1>

        <p
          ref={dateRef}
          className="text-center text-[clamp(0.9rem,2.2vw,1.75rem)] uppercase leading-[1.5] tracking-[0.22em] text-ivory/90"
          style={dateFontSize ? { fontSize: `${dateFontSize}px` } : undefined}
        >
          <span className="whitespace-nowrap">{wedding.dateLong}</span>{" "}
          <span className="whitespace-nowrap">| {wedding.city}</span>
        </p>
      </div>

      <a
        href="#schedule"
        aria-label="Scroll to see the events"
        className="absolute bottom-8 text-xs uppercase tracking-[0.2em] text-ivory/75 transition-colors hover:text-ivory"
      >
        Scroll
      </a>
    </section>
  );
}
