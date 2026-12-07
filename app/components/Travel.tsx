import { hotels, venues } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

export function Travel() {
  return (
    <Section
      id="travel"
      title="Travel & Stay"
      intro="We recommend flying into Milan and taking the train to Lake Como. The wedding party and family will be staying at Hotel Como and The Padel Resort. We kindly suggest booking accommodations in the vicinity of these hotels, as shuttle service will be provided to them at the end of each wedding day."
      // Castello Durini photo behind a dark wash so the light text stays
      // legible and the section stays neutral.
      className="bg-cover bg-center text-ink [--color-accent-soft:var(--color-page)] [--color-accent:var(--color-page)] [--color-border:var(--color-page)] [--color-ink:var(--color-page)] [--color-muted:var(--color-page)] bg-[linear-gradient(rgb(0_0_0/0.45),rgb(0_0_0/0.45)),url('/images/castello%20durini.webp')]"
    >
      <FadeIn>
        <p className="text-center font-heroInitial text-3xl">Where to Stay</p>
      </FadeIn>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {hotels.map((hotel, i) => (
          <FadeIn key={hotel.name} delay={i * 80}>
            <div className="flex h-full flex-col items-center rounded-sm border border-hairline p-8 text-center">
              <h3 className="font-display text-2xl">{hotel.name}</h3>
              <p className="mt-2 font-description font-extralight text-muted">
                {hotel.address}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  href={hotel.website}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost hover:bg-page/20"
                >
                  Website
                </a>
                <a
                  href={
                    hotel.mapsUrl ??
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.mapsQuery)}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost hover:bg-page/20"
                >
                  View on Map
                </a>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>

      <FadeIn>
        <p className="mt-16 text-center font-heroInitial text-3xl">Wedding Venues</p>
      </FadeIn>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {" "}
        {venues.map((venue, i) => (
          <FadeIn key={venue.name} delay={i * 80}>
            <div className="flex h-full flex-col items-center rounded-sm border border-hairline p-8 text-center">
              <p className="eyebrow">{venue.day}</p>
              <h3 className="mt-3 font-display text-2xl">{venue.name}</h3>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost hover:bg-page/20 mt-6"
              >
                Get Directions
              </a>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
