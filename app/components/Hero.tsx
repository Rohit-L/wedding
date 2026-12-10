import { useLayoutEffect, useRef, useState } from "react";
import { couple, heroImage, wedding } from "~/data/wedding";

export function Hero() {
  const nameRef = useRef<HTMLHeadingElement>(null);
  const dateRef = useRef<HTMLParagraphElement>(null);
  const [dateFontSize, setDateFontSize] = useState<number | null>(null);

  // Keep the date/location line's rendered width proportional to the names'
  // width: measure how much width the date text produces per pixel of
  // font-size, then solve for the font-size that makes it a fraction of the
  // names' width, but never wider than the screen (the line stays on one row).
  const DATE_TO_NAME_WIDTH_RATIO = 0.75;
  const MIN_DATE_FONT_SIZE_PX = 8;
  const SIDE_PADDING_PX = 24; // matches the section's px-6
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
      const sectionWidth = dateEl.closest("section")?.clientWidth ?? window.innerWidth;
      const fitSize = ((sectionWidth - SIDE_PADDING_PX * 2) * 0.98) / widthPerFontSize;
      setDateFontSize(
        Math.max(
          Math.min(targetSize, fitSize, MAX_DATE_FONT_SIZE_PX),
          MIN_DATE_FONT_SIZE_PX,
        ),
      );
    };

    applyScale();

    const observer = new ResizeObserver(applyScale);
    observer.observe(nameEl);
    const section = dateEl.closest("section");
    if (section) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="top"
      // Its height is set by `.hero-screen` in app.css (min-h-screen is the
      // fallback for browsers without the lvh unit).
      className="hero-screen relative z-0 flex min-h-screen flex-col items-center overflow-hidden px-6 pb-20 pt-28 text-center text-ivory"
      style={{ textShadow: "0 2px 20px rgb(0 0 0 / 35%)", backgroundColor: "#33312b" }}
    >
      {/* Full-bleed photo. The gradient is a second background layer, so it
          shows through as an elegant placeholder until heroImage is set. */}
      <div
        aria-hidden
        className="screen-photo absolute inset-x-0 top-0 -z-20 bg-cover bg-[position:44%_center]"
        style={{
          backgroundImage: `${heroImage ? `url(${JSON.stringify(heroImage)}), ` : ""}linear-gradient(160deg, #6b6558, #33312b)`,
        }}
      />
      {/* Darkening scrim so light text stays legible over any photo. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/25 md:bg-black/40" />
      {/* Phones: the photo stays bright up top and darkens towards the bottom,
          where the names sit, so the couple are not dimmed. */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-[65%] bg-gradient-to-t from-black/75 via-black/40 to-transparent md:hidden"
      />
      {/* iPhone only (see `.ios-edge` in app.css): the photo's top edge fades
          into the dark Safari paints behind the clock. */}
      <div aria-hidden className="ios-edge ios-edge-top absolute inset-x-0 top-0 -z-10 h-24" />

      {/* Names and date sit together as one group: in the lower part of the
          screen on phones (clear of the couple), centred on larger screens. */}
      <div className="hero-in flex flex-1 flex-col items-center justify-end gap-6 md:justify-center md:gap-8">
        {/* The names always sit on one line; the font size scales with the
            viewport width so they fit at every screen size. */}
        <h1
          ref={nameRef}
          aria-label={`${couple.partnerOne} & ${couple.partnerTwo}`}
          className="flex flex-row items-center justify-center gap-[0.25em] whitespace-nowrap text-center font-heroInitial text-[clamp(2rem,12vw,10rem)] font-normal leading-[1.2] tracking-[0em]"
        >
          <span aria-hidden>{couple.partnerOne}</span>
          <span aria-hidden className="text-[0.7em]">&amp;</span>
          <span aria-hidden>{couple.partnerTwo}</span>
        </h1>

        {/* Phones: date and place stack on two lines at a fixed readable size.
            md and up: one line whose size follows the names (--date-fs). */}
        <p
          ref={dateRef}
          className="flex flex-col items-center whitespace-nowrap text-center text-base uppercase leading-[1.6] tracking-[0.14em] text-ivory/90 md:block md:text-[length:var(--date-fs,clamp(0.9rem,2.2vw,1.75rem))] md:leading-[1.5] md:tracking-[0.22em]"
          style={
            dateFontSize
              ? ({ "--date-fs": `${dateFontSize}px` } as React.CSSProperties)
              : undefined
          }
        >
          <span>{wedding.dateLong}</span>
          <span aria-hidden className="hidden md:inline">
            {" "}
            |{" "}
          </span>
          <span>{wedding.city}</span>
        </p>
      </div>

    </section>
  );
}
