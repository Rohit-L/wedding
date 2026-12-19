import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("enter", "routes/enter.tsx"),
  // The wedding as a calendar entry, for the "Add to calendar" links.
  route("wedding.ics", "routes/calendar.ts"),
  // Where the home page reports that a guest has it open (the Visits tab).
  route("visit", "routes/visit.ts"),
  // Other versions of the site, to compare with the home page (app/new9 to
  // app/new19). /new to /new8 were removed.
  route("new9", "routes/new9.tsx"),
  route("new10", "routes/new10.tsx"),
  route("new11", "routes/new11.tsx"),
  route("new12", "routes/new12.tsx"),
  route("new13", "routes/new13.tsx"),
  route("new14", "routes/new14.tsx"),
  route("new15", "routes/new15.tsx"),
  route("new16", "routes/new16.tsx"),
  route("new17", "routes/new17.tsx"),
  route("new18", "routes/new18.tsx"),
  route("new19", "routes/new19.tsx"),
  // The couple's own page: who has answered (lib/hosts.server.ts).
  route("replies", "routes/replies.tsx"),
] satisfies RouteConfig;
