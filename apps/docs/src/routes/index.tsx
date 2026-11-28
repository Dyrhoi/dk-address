import { createFileRoute } from "@tanstack/react-router";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingSections } from "@/components/landing/landing-sections";
import { baseOptions } from "@/lib/layout.shared";
import { appDescription, appName, pageTitle } from "@/lib/shared";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => {
    const title = pageTitle("Address autocomplete for KDS Adressevælger");
    return {
      meta: [
        { title },
        { name: "description", content: appDescription },
        { property: "og:title", content: title },
        { property: "og:description", content: appDescription },
        { property: "og:site_name", content: appName },
      ],
    };
  },
});

function Home() {
  return (
    <HomeLayout {...baseOptions()} links={[{ text: "Documentation", url: "/docs" }]}>
      <main className="flex flex-col">
        <LandingHero />
        <LandingSections />
      </main>
    </HomeLayout>
  );
}
