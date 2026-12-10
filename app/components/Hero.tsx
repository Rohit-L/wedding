import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IosLift } from "~/components/IosLift";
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

  // iPhone Safari fills whatever lies outside the page with the page's
  // background, which on this page is the photo's dark (see `.hero-screen` in
  // app.css). At the very end of the page the space under Safari's toolbar is
  // outside the page, so for that last stretch the page takes its own colour
  // back; otherwise a dark bar shows below the cream FAQ.
  //
  // Not on an iPhone Duo's outer screen, though, where Safari keeps its buttons
  // in a strip down the side that is filled with the same colour: that strip
  // stays dark to the very end, and the dark under the toolbar joins it. Two
  // ways to tell that screen, since a phone need not report both alike: the
  // page is narrower than the screen, or it is an upright phone's page far
  // squatter than any other iPhone's (382 x 580-618 there; the others are at
  // least 1.7 times as tall as wide).
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const { innerWidth: wide, innerHeight: tall } = window;
      const narrower = window.screen.width - wide > 40;
      const squat =
        wide > 375 && wide < 480 && tall > wide && tall / wide < 1.66;
      const sideStrip = narrower || squat;
      root.classList.toggle(
        "page-end",
        !sideStrip &&
          window.scrollY + window.innerHeight >= root.scrollHeight - 120,
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.classList.remove("page-end");
    };
  }, []);

  return (
    <>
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
        className="absolute inset-0 -z-20 bg-cover bg-[position:44%_center]"
        style={{
          backgroundImage: `${heroImage ? `url(${JSON.stringify(heroImage)}), ` : ""}linear-gradient(160deg, #6b6558, #33312b)`,
        }}
      />
      {/* Darkening scrim so light text stays legible over any photo. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/40" />
      {/* iPhone only (see `.ios-edge` in app.css): the photo's top edge melts
          into the colour Safari paints behind the clock. */}
      <div aria-hidden className="ios-edge ios-edge-top absolute inset-x-0 top-0 -z-10 h-24" />

      {/* Names and date sit together in the remaining space between the top
          padding and the scroll cue, so they land in the true vertical
          middle as one group. */}
      <div className="hero-in flex flex-1 flex-col items-center justify-center gap-8">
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

        <p
          ref={dateRef}
          className="whitespace-nowrap text-center text-[clamp(0.9rem,2.2vw,1.75rem)] uppercase leading-[1.5] tracking-[0.14em] text-ivory/90 md:tracking-[0.22em]"
          style={dateFontSize ? { fontSize: `${dateFontSize}px` } : undefined}
        >
          {wedding.dateLong} | {wedding.city}
        </p>
      </div>

    </section>
    {/* iPhone: start with the photo running under the clock. */}
    <IosLift />
    </>
  );
}
