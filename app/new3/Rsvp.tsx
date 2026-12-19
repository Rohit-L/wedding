import { RsvpForm } from "~/components/RsvpForm";
import { rsvpDeadline } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";

import { Shell } from "./Shell";

/**
 * The RSVP, a burgundy panel as on the home page. The form is the home
 * page's own and posts to the home page, as it does there.
 */
export function Rsvp() {
  return (
    <Shell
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
    </Shell>
  );
}
