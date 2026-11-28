import { Link } from "@tanstack/react-router";
import { Card, Cards } from "fumadocs-ui/components/card";
import { ArrowRight, Blocks, ListOrdered, Palette, TextCursorInput } from "lucide-react";
import type { ReactNode } from "react";
import { ReferenceIcon } from "@/components/references";

const features: { icon: ReactNode; title: string; body: ReactNode }[] = [
  {
    icon: <TextCursorInput />,
    title: "The caret moves to the next part",
    body: "Picking a street leaves the caret where the house number goes. Picking a building leaves it where floor and door go.",
  },
  {
    icon: <ListOrdered />,
    title: "House numbers match as you type",
    body: (
      <>
        KDS only matches whole house numbers. dk-address matches a street&apos;s numbers by prefix,
        so <code>2</code> already finds <code>28</code>.
      </>
    ),
  },
  {
    icon: <Palette />,
    title: "Your styles or your library",
    body: "Unstyled parts that take your classes, ready blocks for shadcn/ui and Ant Design, or a hook for any other autocomplete.",
  },
];

const comparison: { topic: string; kds: ReactNode; ours: ReactNode }[] = [
  {
    topic: "Install",
    kds: "Copy files from GitHub, again for every update",
    ours: <code>npm i @dk-address/react</code>,
  },
  { topic: "Types", kds: "None: plain JavaScript", ours: "TypeScript, with English names" },
  {
    topic: "Your code reads",
    kds: "KDS's response format, so KDS's API changes reach your code",
    ours: "dk-address's types, so API changes are handled in an update",
  },
  {
    topic: "After picking a street",
    kds: "The text is replaced; the caret isn't placed",
    ours: "The caret goes where the house number goes",
  },
  {
    topic: "House numbers",
    kds: (
      <>
        Whole numbers only: <code>2</code> doesn&apos;t find <code>28</code>
      </>
    ),
    ours: "Matched by prefix as you type",
  },
  {
    topic: "Styling",
    kds: "Global CSS classes",
    ours: "Your classes on each part, or shadcn/ui and Ant Design blocks",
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
            What dk-address adds to KDS Adressevælger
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
            Compared with KDS&apos;s own component
          </h2>
          <p className="mt-2 text-fd-muted-foreground">
            KDS publishes a JavaScript component on GitHub. Both find the same addresses;
            here&apos;s what changes for your code and for the people filling in the field.
          </p>
          <div className="mt-6 overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-fd-muted text-fd-muted-foreground">
                <tr>
                  <th scope="col" className="w-1/4 px-4 py-2.5 font-medium">
                    <span className="sr-only">Topic</span>
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    KDS&apos;s component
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
            to="/docs/$"
            params={{ _splat: "kds-component" }}
            className={`mt-4 inline-flex items-center gap-1 text-sm ${linkClass}`}
          >
            The full comparison
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </section>

        <section aria-labelledby="start" className="border-t py-12 lg:py-16">
          <h2 id="start" className="text-2xl font-semibold tracking-tight">
            Start from what you already use
          </h2>
          <p className="mt-2 text-fd-muted-foreground">
            Every path uses the same search and caret handling. Only the UI around it changes.
          </p>
          <Cards className="mt-6 lg:grid-cols-4">
            <Card
              icon={<ReferenceIcon icon="shadcn" />}
              title="shadcn/ui"
              href="/docs/blocks/shadcn"
              description="A styled field you copy into components/ui and own."
            />
            <Card
              icon={<ReferenceIcon icon="antd" />}
              title="Ant Design"
              href="/docs/blocks/antd"
              description="An AutoComplete that works as a Form.Item control."
            />
            <Card
              icon={<Palette />}
              title="Tailwind or your own CSS"
              href="/docs/guides/styling"
              description="Style the unstyled parts and wrap them in your own field."
            />
            <Card
              icon={<Blocks />}
              title="MUI, Mantine and others"
              href="/docs/guides/component-libraries"
              description="Drive your library's own autocomplete with a hook."
            />
          </Cards>
          <p className="mt-6 text-sm text-fd-muted-foreground">
            For apps without React,{" "}
            <Link
              to="/docs/$"
              params={{ _splat: "reference/core" }}
              className={`font-mono ${linkClass}`}
            >
              @dk-address/core
            </Link>{" "}
            has the same behaviour without a framework.
          </p>
        </section>
      </div>

      <footer className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-fd-muted-foreground sm:px-6">
          Address data from{" "}
          <a
            href="https://confluence.kds.dk/spaces/ADV/pages/234782998/Adressev%C3%A6lger+Adressevask"
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-4 hover:text-fd-foreground"
          >
            KDS Adressevælger
          </a>{" "}
          by Klimadatastyrelsen.
        </p>
      </footer>
    </>
  );
}
