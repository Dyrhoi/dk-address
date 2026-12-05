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

/** A path on the site as a full URL, for links that leave it, like social cards and schema.org. */
export function siteHref(path: string): string {
  return new URL(path, siteUrl).href;
}

/** The logo's social card, drawn by `bun run icons`. A blog cover's card is drawn by `bun run covers`. */
export const defaultCard = "/og.png";

/** A blog post's dates and author, for Open Graph's `article` tags. */
export interface ArticleMeta {
  published?: Date;
  modified?: Date;
  /** The author's profile URL. */
  author?: string;
}

/**
 * A page's title, description, canonical link and social card. `image` is the card's path on the
 * site, 1200 by 630. `article` makes it an Open Graph article, and `structuredData` adds
 * schema.org JSON-LD.
 */
export function pageHead({
  title,
  description,
  path,
  image = defaultCard,
  article,
  structuredData,
}: {
  title: string;
  description?: string;
  path: string;
  image?: string;
  article?: ArticleMeta;
  structuredData?: Record<string, unknown>;
}) {
  const url = siteHref(path);
  return {
    meta: [
      { title },
      { property: "og:title", content: title },
      { property: "og:site_name", content: appName },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:url", content: url },
      { property: "og:locale", content: localeOf(path) === "da" ? "da_DK" : "en_US" },
      { property: "og:image", content: siteHref(image) },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(description
        ? [
            { name: "description", content: description },
            { property: "og:description", content: description },
          ]
        : []),
      ...articleMeta(article),
      // TanStack writes it as an escaped <script type="application/ld+json">.
      ...(structuredData ? [{ "script:ld+json": structuredData }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

function articleMeta(article: ArticleMeta | undefined) {
  if (!article) return [];
  const meta: { property: string; content: string }[] = [];
  if (article.published) {
    meta.push({ property: "article:published_time", content: isoDate(article.published) });
  }
  if (article.modified) {
    meta.push({ property: "article:modified_time", content: isoDate(article.modified) });
  }
  // One author: TanStack keeps a single meta tag per property.
  if (article.author) meta.push({ property: "article:author", content: article.author });
  return meta;
}

/** `2026-11-24`. Posts have dates, not times. */
export function isoDate(date: Date | string): string {
  return new Date(date).toISOString().slice(0, 10);
}
