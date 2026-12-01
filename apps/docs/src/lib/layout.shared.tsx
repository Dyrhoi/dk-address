import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Logo } from "@/components/brand/logo";
import { appName, docsRoute, githubUrl } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    // A GitHub icon in the nav, on the landing page and in the docs.
    githubUrl,
    nav: {
      title: (
        <>
          <Logo className="size-6" />
          {appName}
        </>
      ),
    },
  };
}

/** The nav links on the Danish pages: the landing page and the blog. */
export const danishLinks = [
  { text: "Dokumentation", url: docsRoute },
  { text: "Blog", url: "/blog" },
];
