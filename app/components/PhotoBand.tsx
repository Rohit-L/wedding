/**
 * A wide photo between two sections. The photo is a little taller than the
 * band and slides inside it as the band crosses the screen, so it appears to
 * move more slowly than the page (`.photo-band` in app.css; browsers without
 * scroll-driven animations show it still).
 */
export function PhotoBand({
  src,
  alt,
  caption,
  position,
}: {
  src: string;
  alt: string;
  caption?: string;
  /** Which part of the photo to keep when it is cropped (CSS object-position). */
  position?: string;
}) {
  return (
    <figure className="photo-band relative h-[70vh] max-h-[50rem] min-h-[22rem] overflow-hidden bg-[#33312b] md:h-[88vh]">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        // Phones rest the photo lower in the band (showing more of its foot)
        // and slide it less; see `.photo-band-img` in app.css.
        className="photo-band-img absolute left-0 top-[-22%] h-[130%] w-full object-cover md:top-[-26%]"
        style={position ? { objectPosition: position } : undefined}
      />
      {caption && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-6 pb-5 pt-16 text-center text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-ivory">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
