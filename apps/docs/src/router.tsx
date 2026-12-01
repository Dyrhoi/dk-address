import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NotFound } from "@/components/not-found";

export function getRouter() {
  return createTanStackRouter({
    routeTree,
    defaultPreload: "intent",
    // Opening a row of a type table writes its id to the hash with `history.replaceState(null, …)`.
    // The router's history hears that as a navigation and would scroll the row to the top. Its own
    // navigations always store whether to scroll to the hash, so skip the ones that don't.
    scrollRestoration: ({ location }) =>
      !location.hash ||
      (location.state as { __hashScrollIntoViewOptions?: unknown }).__hashScrollIntoViewOptions !==
        undefined,
    defaultNotFoundComponent: NotFound,
  });
}
