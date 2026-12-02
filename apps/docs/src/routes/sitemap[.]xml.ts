import { createFileRoute } from "@tanstack/react-router";
import { getPosts } from "@/lib/blog";
import { siteUrl } from "@/lib/shared";
import { blogSource, source } from "@/lib/source";

/**
 * The landing page, the blog and every docs page, for search engines. `public/robots.txt` points
 * here. Posts get a `lastmod` from `updated`, or `date`, so search engines see a rewrite.
 */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const entries: { path: string; lastmod?: Date }[] = [
          { path: "/" },
          { path: "/blog" },
          ...getPosts(blogSource.getPages()).map((post) => ({
            path: post.url,
            lastmod: post.updated ?? post.date,
          })),
          ...source.getPages().map((page) => ({ path: page.url })),
        ];
        const urls = entries
          .map(({ path, lastmod }) => {
            const loc = `<loc>${new URL(path, siteUrl).href}</loc>`;
            const mod = lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : "";
            return `  <url>${loc}${mod}</url>`;
          })
          .join("\n");
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          { headers: { "content-type": "application/xml; charset=utf-8" } },
        );
      },
    },
  },
});
