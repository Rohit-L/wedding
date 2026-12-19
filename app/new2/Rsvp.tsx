import { RsvpForm } from "~/components/RsvpForm";
import { rsvpDeadline } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";

import { CenterShell } from "./Shell";

/**
 * The RSVP, centred. The form is the home page's own and posts to the home
 * page, as it does there. It is a burgundy panel unless `light`: a guest who
 * is shown the Registry gets it on the page's own colour, so the two
 * burgundy panels don't run into one another.
 */
export function Rsvp({ light = false }: { light?: boolean }) {
  return (
    <CenterShell
      id="rsvp"
      title="RSVP"
      intro={`We'd be honored to have you celebrate with us. Please respond for each guest in your party by ${rsvpDeadline}.`}
      className={light ? "" : BURGUNDY_PANEL}
    >
      <RsvpForm />
    </CenterShell>
  );
}
