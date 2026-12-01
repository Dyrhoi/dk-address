export const appName = "dk-address";
export const appDescription =
  "Dansk adresse-autocomplete til React, bygget på KDS Adressevælger, der har afløst DAWA's autocomplete.";
export const docsRoute = "/docs";
/** Where the site is deployed, for canonical links, the sitemap and social cards. */
export const siteUrl = "https://dk-address.dyrhoi.com";
export const githubUrl = "https://github.com/Dyrhoi/dk-address";

/**
 * The docs are in English, like the code. The landing page and the blog are in Danish, for
 * people searching in Danish, e.g. for a way off DAWA.
 */
export type Locale = "en" | "da";

export function localeOf(pathname: string): Locale {
  return pathname === "/" || pathname === "/blog" || pathname.startsWith("/blog/") ? "da" : "en";
}

/** `Quickstart | dk-address`, or just the app name for the home page. */
export function pageTitle(title?: string): string {
  return title ? `${title} | ${appName}` : appName;
}

/** A page's title, description, canonical link and social card. */
export function pageHead({
  title,
  description,
  path,
}: {
  title: string;
  description?: string;
  path: string;
}) {
  const url = new URL(path, siteUrl).href;
  return {
    meta: [
      { title },
      { property: "og:title", content: title },
      { property: "og:site_name", content: appName },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:locale", content: localeOf(path) === "da" ? "da_DK" : "en_US" },
      // Drawn by `bun run icons`.
      { property: "og:image", content: new URL("/og.png", siteUrl).href },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(description
        ? [
            { name: "description", content: description },
            { property: "og:description", content: description },
          ]
        : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
