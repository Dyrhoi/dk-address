export const appName = "dk-address";
export const appDescription =
  "Danish address autocomplete for React, built on KDS Adressevælger, the replacement for DAWA's autocomplete.";
export const docsRoute = "/docs";

/** `Quickstart | dk-address`, or just the app name for the home page. */
export function pageTitle(title?: string): string {
  return title ? `${title} | ${appName}` : appName;
}
