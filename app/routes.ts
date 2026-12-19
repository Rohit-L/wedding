import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("enter", "routes/enter.tsx"),
  // The wedding as a calendar entry, for the "Add to calendar" links.
  route("wedding.ics", "routes/calendar.ts"),
  // Where the home page reports that a guest has it open (the Visits tab).
  route("visit", "routes/visit.ts"),
  // Other versions of the site, to compare with the home page: the home
  // page as it was on 14 December 2026 (app/new), the site as a run of
  // posters (app/new2), and the site announced by running ribbons (app/new3).
  route("new", "routes/new.tsx"),
  route("new2", "routes/new2.tsx"),
  route("new3", "routes/new3.tsx"),
  // The couple's own page: who has answered (lib/hosts.server.ts).
  route("replies", "routes/replies.tsx"),
] satisfies RouteConfig;
