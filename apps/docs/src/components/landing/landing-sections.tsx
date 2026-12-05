import { Card, Cards } from "fumadocs-ui/components/card";
import { Blocks, Code, Palette, Rocket } from "lucide-react";
import type { ReactNode } from "react";
import { ReferenceIcon } from "@/components/references";
import { cn } from "@/lib/cn";
import { AnywhereSection } from "./anywhere-section";
import { DawaSection } from "./dawa-section";
import { LandingFeatures } from "./landing-features";
import { Section, SectionHeader, SectionLink, SectionLinks } from "./section-header";

type Cell = { value: ReactNode; note?: ReactNode };

/**
 * Our field against KDS' own component, version 5.0.1 (the blog post's table has every row).
 * `context` says what the row is about in a situation; `better` marks the side that handles it
 * best, highlighted like a benchmark table. Each cell reads on its own too, since people start
 * at the highlighted one. Keep the KDS row honest: it's what makes the rest believable.
 */
const comparison: {
  topic: string;
  context: string;
  ours: Cell;
  kds: Cell;
  better: "ours" | "kds";
}[] = [
  {
    topic: "Installation",
    context: "Sådan kommer feltet ind i projektet",
    ours: { value: <code>npm i @dk-address/react</code>, note: "Opdateres som alle andre pakker" },
    kds: { value: "Kopiér filerne fra GitHub", note: "Og gør det igen ved hver ny version" },
    better: "ours",
  },
  {
    topic: "Typer",
    context: "Det, din editor kan hjælpe med",
    ours: {
      value: "TypeScript, med engelske navne",
      note: "Din kode læser typerne, ikke KDS' svar",
    },
    kds: { value: "Ingen typer", note: "Ren JavaScript med KDS' danske feltnavne" },
    better: "ours",
  },
  {
    // The topic names the feature, so the row reads at a glance. KDS writes the street's title,
    // "Vesterbrogade 1620 København V", and leaves the caret at its end (the blog post has it).
    topic: "Smart markør",
    context: "Man vælger en vej på listen",
    ours: {
      value: "Markøren flytter til husnummeret",
      note: "Og efter nummeret videre til etage og dør",
    },
    kds: {
      value: "Markøren står til sidst i feltet",
      note: (
        <>
          Skriver man 28, står der <code>København V28</code>
        </>
      ),
    },
    better: "ours",
  },
  {
    // Checked with the probe: "Vesterbrogade 2, 1620" finds nothing, there's no plain 2.
    topic: "Husnumre",
    context: "Man skriver Vesterbrogade 2 og leder efter nr. 28",
    ours: { value: "Foreslår husnumre fra første tegn", note: "Ved 2 vises 2A, 20, 28 og flere" },
    kds: { value: "Foreslår kun hele husnumre", note: "Ved 2 er listen tom, til der står 28" },
    better: "ours",
  },
  {
    topic: "Styling",
    context: "Få feltet til at ligne resten af appen",
    ours: {
      value: "Dine egne klasser på hver del",
      note: "Eller en færdig blok til shadcn/ui og Ant Design",
    },
    kds: { value: "Globale CSS-klasser", note: "På en liste, komponenten selv tegner" },
    better: "ours",
  },
  {
    topic: "Tastatur",
    context: "Man bladrer i listen med piletasterne",
    ours: { value: "Fokus bliver i feltet", note: "Som ARIA-mønstret for combobox beskriver" },
    kds: { value: "Fokus flytter ned i listen", note: "Væk fra feltet, man skriver i" },
    better: "ours",
  },
  {
    topic: "Udgiver",
    context: "Hvem der står bag",
    ours: { value: "Et open source-projekt", note: "MIT-licens, bygget på KDS' API" },
    kds: { value: "KDS selv", note: "Den officielle komponent" },
    better: "kds",
  },
];

/** A result, highlighted on the side that handles the row best. */
function ResultCell({ cell, side, better }: { cell: Cell; side: "ours" | "kds"; better: boolean }) {
  return (
    <td
      className={cn(
        "border-l px-5 py-4 align-top",
        better && (side === "ours" ? "bg-fd-primary/15" : "bg-fd-secondary"),
      )}
    >
      <span
        className={cn(
          "block",
          better ? "font-semibold text-fd-foreground" : "text-fd-foreground/80",
        )}
      >
        {cell.value}
      </span>
      {cell.note && (
        <span className="mt-1 block text-xs text-fd-muted-foreground">{cell.note}</span>
      )}
    </td>
  );
}

/** A section with its header above what it shows. */
function Row({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section labelledBy={id}>
      <SectionHeader id={id} eyebrow={eyebrow} title={title}>
        {intro}
      </SectionHeader>
      <div className="mt-10 min-w-0 lg:mt-12">{children}</div>
    </Section>
  );
}

/** Everything under the hero: what dk-address adds, the move from DAWA, where it runs, and where to start. */
export function LandingSections() {
  return (
    <>
      {/* Each section draws its own line across the page and keeps its content in the column. */}
      <LandingFeatures />
      <DawaSection />
      <AnywhereSection />

      <Row
        id="compare"
        eyebrow="Sammenligning"
        title="Sammenlignet med komponenten fra KDS"
        intro={
          <>
            <p>
              KDS udgiver en JavaScript-komponent på GitHub. Begge finder de samme adresser. Her er
              forskellen for din kode og for dem, der udfylder feltet.
            </p>
            <SectionLinks>
              <SectionLink
                to="/blog/$slug"
                params={{ slug: "kds-adressevaelger-react" }}
                hash="hvad-med-kds-egen-komponent"
              >
                Hele sammenligningen
              </SectionLink>
            </SectionLinks>
          </>
        }
      >
        {/* Ours first, as in a benchmark table: the side that handles a row best is tinted,
            in the primary colour for us and grey for KDS. */}
        <div className="overflow-x-auto rounded-xl border bg-fd-card">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <colgroup>
              <col className="w-[30%]" />
              <col className="w-[35%]" />
              <col className="w-[35%]" />
            </colgroup>
            <thead className="bg-fd-muted/60">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  <span className="sr-only">Emne</span>
                </th>
                <th scope="col" className="border-l bg-fd-primary/25 px-5 py-3 font-semibold">
                  dk-address
                </th>
                <th scope="col" className="border-l px-5 py-3 font-semibold">
                  KDS&apos; komponent
                </th>
              </tr>
            </thead>
            <tbody className="[&_code]:font-mono [&_code]:text-[0.92em]">
              {comparison.map(({ topic, context, ours, kds, better }) => (
                <tr key={topic} className="border-t">
                  <th scope="row" className="px-5 py-4 align-top font-normal">
                    <span className="block font-semibold">{topic}</span>
                    <span className="mt-1 block text-[0.8125rem] text-fd-muted-foreground">
                      {context}
                    </span>
                  </th>
                  <ResultCell cell={ours} side="ours" better={better === "ours"} />
                  <ResultCell cell={kds} side="kds" better={better === "kds"} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-fd-muted-foreground">
          Sammenlignet med version 5.0.1 af KDS&apos; komponent, den nyeste i november 2026.
        </p>
      </Row>

      <Row
        id="start"
        eyebrow="Kom i gang"
        title="Start med det, du allerede bruger"
        intro={
          <p>
            Begynd med Quickstart i React. Bruger din app ikke React, henter du feltet som
            webkomponenter fra et CDN.
          </p>
        }
      >
        <Cards className="lg:grid-cols-3">
          <Card
            icon={<Rocket />}
            title="Quickstart"
            href="/docs/quickstart"
            description="Installér @dk-address/react, og vis et adressefelt, der virker."
          />
          <Card
            icon={<Code />}
            title="Uden React"
            href="/docs/guides/vanilla"
            description="Webkomponenter fra et CDN til almindelig HTML, Vue og Angular."
          />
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
      </Row>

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
