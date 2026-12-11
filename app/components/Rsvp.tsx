import { BURGUNDY_PANEL } from "~/lib/panels";
import { rsvpDeadline } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { RsvpForm } from "./RsvpForm";
import { Section } from "./Section";

/**
 * The RSVP section of the home page. It is a burgundy panel by default; `light` drops the panel
 * for the plain page background. Guests who don't see the Registry get the
 * light version, so RSVP doesn't sit burgundy-on-burgundy against Our Story.
 */
export function Rsvp({ light = false }: { light?: boolean }) {
  return (
    <Section
      id="rsvp"
      title="RSVP"
      intro={`We'd be honored to have you celebrate with us. Please respond for each guest in your party by ${rsvpDeadline}.`}
      className={light ? "" : BURGUNDY_PANEL}
    >
      {/* The form fades up as it comes into view, like the other sections'
          contents. It can run to several screens, so it does not wait for an
          eighth of itself to be on screen. */}
      <FadeIn eager>
        <RsvpForm />
      </FadeIn>
    </Section>
  );
}
