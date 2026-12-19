import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("enter", "routes/enter.tsx"),
  // The wedding as a calendar entry, for the "Add to calendar" links.
  route("wedding.ics", "routes/calendar.ts"),
  // Where the home page reports that a guest has it open (the Visits tab).
  route("visit", "routes/visit.ts"),
  // A second version of the site, to compare with the home page (app/new).
  route("new", "routes/new.tsx"),
  // And another, a different idea again (app/new2).
  route("new2", "routes/new2.tsx"),
  // And a third (app/new3).
  route("new3", "routes/new3.tsx"),
  route("new4", "routes/new4.tsx"),
  route("new5", "routes/new5.tsx"),
  route("new6", "routes/new6.tsx"),
  route("new7", "routes/new7.tsx"),
  route("new8", "routes/new8.tsx"),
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
