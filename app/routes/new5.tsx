import type { Route } from "./+types/new5";

import { requireGuestForPage } from "~/lib/auth.server";
import { New5Page } from "~/new5/Page";

// The row of photographs, the photograph seen whole and the way words arrive
// are the home page's (site.css); everything else this page looks like is in
// new5.css.
import "~/site/site.css";
import "~/new5/new5.css";

/**
 * `/new5`: the home page's content in marigold and black, opening on a title
 * page that the rest comes up over, to compare with it. Signed-in guests
 * only, like the home page. Its RSVP form posts to the home page's action,
 * so a reply made here is saved in the same way.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuestForPage(request);
  return null;
}

export default function New5() {
  return <New5Page />;
}
