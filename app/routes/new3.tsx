import type { Route } from "./+types/new3";

import { requireGuestForPage } from "~/lib/auth.server";
import { New3Page } from "~/new3/Page";

// The row of photographs, the photograph seen whole and the way words arrive
// are the home page's (site.css); everything else this page looks like is in
// new3.css.
import "~/site/site.css";
import "~/new3/new3.css";

/**
 * `/new3`: the home page's content as a white page with black lettering, to
 * compare with it. Signed-in guests only, like the home page. Its RSVP form
 * posts to the home page's action, so a reply made here is saved in the same
 * way.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuestForPage(request);
  return null;
}

export default function New3() {
  return <New3Page />;
}
