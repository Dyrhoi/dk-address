import { createFileRoute } from "@tanstack/react-router";
import { siteUrl } from "@/lib/shared";
import { blogSource, source } from "@/lib/source";

/** The landing page, the blog and every docs page, for search engines. `public/robots.txt` points here. */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const paths = [
          "/",
          "/blog",
          ...blogSource.getPages().map((page) => page.url),
          ...source.getPages().map((page) => page.url),
        ];
        const urls = paths
          .map((path) => `  <url><loc>${new URL(path, siteUrl).href}</loc></url>`)
          .join("\n");
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          { headers: { "content-type": "application/xml; charset=utf-8" } },
        );
      },
    },
  },
});
