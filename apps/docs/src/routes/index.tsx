import { createFileRoute } from "@tanstack/react-router";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingSections } from "@/components/landing/landing-sections";
import { baseOptions, danishLinks } from "@/lib/layout.shared";
import { pageHead, pageTitle } from "@/lib/shared";
import { siteStructuredData } from "@/lib/structured-data";

export const Route = createFileRoute("/")({
  component: Home,
  head: () =>
    pageHead({
      title: pageTitle("KDS Adressevælger i React, alternativ til DAWA autocomplete"),
      description:
        "DAWA er lukket. dk-address er et dansk adressefelt til React, bygget på KDS Adressevælger: vejnavn, husnummer, etage og dør, med TypeScript og færdige blokke.",
      path: "/",
      structuredData: siteStructuredData(),
    }),
});

function Home() {
  return (
    <HomeLayout {...baseOptions()} links={danishLinks}>
      <main className="flex flex-col">
        <LandingHero />
        <LandingSections />
      </main>
    </HomeLayout>
  );
}
