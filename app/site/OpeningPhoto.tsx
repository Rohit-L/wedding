/**
 * The photograph the sign-in page and the home page both open on, filling
 * the screen: a wide cut, and a tall cut of the same photograph for a screen
 * held upright. Both pages place it the same way (`.n3-open` in site.css),
 * so signing in leaves it where it is. root.tsx asks for the same two files
 * ahead of time.
 */
export const OPENING_PHOTO = {
  wide: "/images/opening.webp",
  tall: "/images/opening-tall.webp",
  /** When the tall cut is used. */
  tallWhen: "(max-aspect-ratio: 1/1)",
} as const;

export function OpeningPhoto() {
  return (
    <picture>
      <source media={OPENING_PHOTO.tallWhen} srcSet={OPENING_PHOTO.tall} />
      <img src={OPENING_PHOTO.wide} alt="" decoding="async" fetchPriority="high" />
    </picture>
  );
}
