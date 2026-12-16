/*
 * Part of /new9. The home page's RSVP section has not changed since commit
 * 9db92e8; it is copied here only so that it sits in that
 * commit's section shell (./Section), with the intro at the size it had
 * then.
 */
import { BURGUNDY_PANEL } from "~/lib/panels";
import { rsvpDeadline } from "~/data/wedding";
import { RsvpForm } from "~/components/RsvpForm";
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
      {/* The form is several screens tall, so its parts float in one at a
          time as each comes into view (see RsvpForm.tsx), not as one block. */}
      {/* Pulled up under the intro: the shared gap above a section's body is
          wider than this short line needs. */}
      <div className="-mt-6 md:-mt-8">
        <RsvpForm />
      </div>
    </Section>
  );
}
