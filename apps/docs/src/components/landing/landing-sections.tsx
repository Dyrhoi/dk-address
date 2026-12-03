import { Link } from "@tanstack/react-router";
import { Card, Cards } from "fumadocs-ui/components/card";
import { ArrowRight, Blocks, ListOrdered, Palette, TextCursorInput } from "lucide-react";
import type { ReactNode } from "react";
import { ReferenceIcon } from "@/components/references";

const features: { icon: ReactNode; title: string; body: ReactNode }[] = [
  {
    icon: <TextCursorInput />,
    title: "Markøren flytter til næste del",
    body: "Vælger man en vej, står markøren dér, hvor husnummeret skal stå. Vælger man et husnummer, står den dér, hvor etage og dør skal stå.",
  },
  {
    icon: <ListOrdered />,
    title: "Husnumre matcher, mens man skriver",
    body: (
      <>
        KDS finder kun hele husnumre. dk-address matcher vejens husnumre på begyndelsen, så{" "}
        <code>2</code> allerede finder <code>28</code>.
      </>
    ),
  },
  {
    icon: <Palette />,
    title: "Din styling eller dit komponentbibliotek",
    body: "Ustylede dele, der tager dine klasser, færdige blokke til shadcn/ui og Ant Design eller en hook til ethvert andet autocomplete-felt.",
  },
];

const comparison: { topic: string; kds: ReactNode; ours: ReactNode }[] = [
  {
    topic: "Installation",
    kds: "Kopiér filer fra GitHub, igen ved hver opdatering",
    ours: <code>npm i @dk-address/react</code>,
  },
  { topic: "Typer", kds: "Ingen: ren JavaScript", ours: "TypeScript, med engelske navne" },
  {
    topic: "Din kode læser",
    kds: "Svarformatet fra KDS, så ændringer i API'et rammer din kode",
    ours: "Typerne fra dk-address, så ændringer i API'et klares i en opdatering",
  },
  {
    topic: "Efter valg af vejnavn",
    kds: "Teksten erstattes, men markøren flyttes ikke",
    ours: "Markøren står dér, hvor husnummeret skal stå",
  },
  {
    topic: "Husnumre",
    kds: (
      <>
        Kun hele numre: <code>2</code> finder ikke <code>28</code>
      </>
    ),
    ours: "Matcher på begyndelsen, mens man skriver",
  },
  {
    topic: "Styling",
    kds: "Globale CSS-klasser",
    ours: "Dine klasser på hver del eller blokke til shadcn/ui og Ant Design",
  },
];

const linkClass =
  "font-medium text-fd-foreground underline decoration-fd-primary underline-offset-4";

/** Everything under the hero: what dk-address adds, how it compares, and where to start. */
export function LandingSections() {
  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <section aria-labelledby="features" className="border-t py-12 lg:py-16">
          <h2 id="features" className="sr-only">
            Hvad dk-address lægger oven på KDS Adressevælger
          </h2>
          <ul className="grid gap-8 sm:grid-cols-3">
            {features.map((feature) => (
              <li key={feature.title}>
                <div className="mb-3 w-fit rounded-lg border bg-fd-muted p-1.5 text-fd-muted-foreground [&_svg]:size-4">
                  {feature.icon}
                </div>
                <h3 className="font-medium">{feature.title}</h3>
                <p className="mt-1 text-sm text-fd-muted-foreground [&_code]:font-mono [&_code]:text-fd-foreground">
                  {feature.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="compare" className="border-t py-12 lg:py-16">
          <h2 id="compare" className="text-2xl font-semibold tracking-tight">
            Sammenlignet med komponenten fra KDS
          </h2>
          <p className="mt-2 text-fd-muted-foreground">
            KDS udgiver en JavaScript-komponent på GitHub. Begge finder de samme adresser. Her er
            forskellen for din kode og for dem, der udfylder feltet.
          </p>
          <div className="mt-6 overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-fd-muted text-fd-muted-foreground">
                <tr>
                  <th scope="col" className="w-1/4 px-4 py-2.5 font-medium">
                    <span className="sr-only">Emne</span>
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Komponenten fra KDS
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-fd-foreground">
                    dk-address
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y [&_code]:font-mono [&_code]:text-[0.8125rem]">
                {comparison.map(({ topic, kds, ours }) => (
                  <tr key={topic}>
                    <th scope="row" className="px-4 py-2.5 font-medium">
                      {topic}
                    </th>
                    <td className="px-4 py-2.5 text-fd-muted-foreground">{kds}</td>
                    <td className="px-4 py-2.5">{ours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link
            to="/blog/$slug"
            params={{ slug: "kds-adressevaelger-react" }}
            hash="hvad-med-kds-egen-komponent"
            className={`mt-4 inline-flex items-center gap-1 text-sm ${linkClass}`}
          >
            Hele sammenligningen
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </section>

        <section aria-labelledby="start" className="border-t py-12 lg:py-16">
          <h2 id="start" className="text-2xl font-semibold tracking-tight">
            Start med det, du allerede bruger
          </h2>
          <p className="mt-2 text-fd-muted-foreground">
            Alle veje bruger samme søgning og markørhåndtering. Kun brugerfladen omkring er
            forskellig.
          </p>
          <Cards className="mt-6 lg:grid-cols-4">
            <Card
              icon={<ReferenceIcon icon="shadcn" />}
              title="shadcn/ui"
              href="/docs/blocks/shadcn"
              description="Et stylet felt, du kopierer ind i components/ui og selv ejer."
            />
            <Card
              icon={<ReferenceIcon icon="antd" />}
              title="Ant Design"
              href="/docs/blocks/antd"
              description="En AutoComplete, der virker som kontrol i et Form.Item."
            />
            <Card
              icon={<Palette />}
              title="Tailwind eller din egen CSS"
              href="/docs/guides/styling"
              description="Style de ustylede dele, og pak dem ind i dit eget felt."
            />
            <Card
              icon={<Blocks />}
              title="MUI, Mantine og andre"
              href="/docs/guides/component-libraries"
              description="Styr dit biblioteks egen autocomplete med en hook."
            />
          </Cards>
          <p className="mt-6 text-sm text-fd-muted-foreground">
            Til apps uden React har{" "}
            <Link
              to="/docs/$"
              params={{ _splat: "reference/core" }}
              className={`font-mono ${linkClass}`}
            >
              @dk-address/core
            </Link>{" "}
            samme opførsel uden et framework.
          </p>
        </section>
      </div>

      <footer className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-fd-muted-foreground sm:px-6">
          Adressedata fra{" "}
          <a
            href="https://confluence.kds.dk/spaces/ADV/pages/234782998/Adressev%C3%A6lger+Adressevask"
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-4 hover:text-fd-foreground"
          >
            KDS Adressevælger
          </a>{" "}
          hos DMI, Kort og Grunddata (tidligere Klimadatastyrelsen).
        </p>
      </footer>
    </>
  );
}
