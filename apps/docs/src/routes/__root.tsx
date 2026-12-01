import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import * as React from "react";
import { logoVariant } from "@/components/brand/logo";
import { logoSvg } from "@/components/brand/pixel-logo";
import { appDescription, pageTitle } from "@/lib/shared";
import { translations } from "@/lib/translations";
import { useLocale } from "@/lib/use-locale";
import appCss from "@/styles/app.css?url";
import { RootProvider } from "fumadocs-ui/provider/tanstack";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      // Pages set their own title and description; these are the fallback.
      {
        title: pageTitle(),
      },
      {
        name: "description",
        content: appDescription,
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      ...(logoVariant === "muted"
        ? // Local development: the muted mark, drawn from the same module as the logo.
          [
            {
              rel: "icon",
              href: `data:image/svg+xml,${encodeURIComponent(logoSvg("muted"))}`,
              type: "image/svg+xml",
            },
          ]
        : // The .ico is for browsers without SVG favicons. `bun run icons` draws all three.
          [
            { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
            { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
            { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
          ]),
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  // The docs are in English; the landing page and the blog are in Danish, Fumadocs' own text too.
  const locale = useLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="flex flex-col min-h-screen">
        <RootProvider i18n={locale === "da" ? { locale, translations } : undefined}>
          <Outlet />
        </RootProvider>
        {/* Vercel Web Analytics and Speed Insights. Both log to the console instead of sending in dev. */}
        <Analytics />
        <SpeedInsights />
        <Scripts />
      </body>
    </html>
  );
}
