import { useRouterState } from "@tanstack/react-router";
import { localeOf, type Locale } from "./shared";

/** The current page's language: English in the docs, Danish on the landing page and the blog. */
export function useLocale(): Locale {
  return useRouterState({ select: (state) => localeOf(state.location.pathname) });
}
