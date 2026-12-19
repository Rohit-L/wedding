import type { Route } from "./+types/new6";

import { requireGuestForPage } from "~/lib/auth.server";
import { New6Page } from "~/new6/Page";

// The row of photographs, the photograph seen whole and the way words arrive
// are the home page's (site.css); everything else this page looks like is in
// new6.css.
import "~/site/site.css";
import "~/new6/new6.css";

/**
 * `/new6`: the home page's content as an evening page, midnight blue with
 * ivory lettering, to compare with it. Signed-in guests only, like the home
 * page. Its RSVP form posts to the home page's action, so a reply made here
 * is saved in the same way.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuestForPage(request);
  return null;
}

export default function New6() {
  return <New6Page />;
}
