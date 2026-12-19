import { RsvpForm } from "./RsvpForm";
import { rsvpDeadline } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";

import { Section } from "./Section";

/**
 * The RSVP section of the home page, a burgundy panel. The form posts to
 * the home page (RsvpForm.tsx).
 */
export function Rsvp() {
  return (
    <Section
      id="rsvp"
      title="RSVP"
      intro={`We'd be honored to have you celebrate with us. Please respond for each guest in your party by ${rsvpDeadline}.`}
      className={BURGUNDY_PANEL}
    >
      {/* Pulled up under the intro: the shared gap above a section's body is
          wider than this short line needs. */}
      <div className="-mt-6 md:-mt-8">
        <RsvpForm />
      </div>
    </Section>
  );
}
