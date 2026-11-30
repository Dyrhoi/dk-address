import { createFileRoute } from "@tanstack/react-router";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingSections } from "@/components/landing/landing-sections";
import { baseOptions } from "@/lib/layout.shared";
import { pageHead, pageTitle } from "@/lib/shared";

export const Route = createFileRoute("/")({
  component: Home,
  head: () =>
    pageHead({
      title: pageTitle("KDS Adressevælger i React, alternativ til DAWA autocomplete"),
      description:
        "DAWA er lukket. dk-address er et dansk adressefelt til React, bygget på KDS Adressevælger: vejnavn, husnummer, etage og dør, med TypeScript og færdige blokke.",
      path: "/",
    }),
});

function Home() {
  return (
    <HomeLayout {...baseOptions()} links={[{ text: "Dokumentation", url: "/docs" }]}>
      <main className="flex flex-col">
        <LandingHero />
        <LandingSections />
      </main>
    </HomeLayout>
  );
}
