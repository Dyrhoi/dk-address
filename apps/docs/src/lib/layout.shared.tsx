import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Logo } from "@/components/brand/logo";
import { appName, githubUrl } from "./shared";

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
