import { Link } from "@tanstack/react-router";
import { ArrowRight, PencilRuler, Server } from "lucide-react";
import {
  createContext,
  Fragment,
  use,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  siAngular,
  siAntdesign,
  siHtml5,
  siReact,
  siShadcnui,
  siSvelte,
  siVuedotjs,
} from "simple-icons";
import { BrandIcon } from "@/components/references";
import { cn } from "@/lib/cn";
import { codeBlocks, CopyButton, sourceOf } from "./code";
import { Section, SectionHeader } from "./section-header";
import AnywhereCode from "./snippets/anywhere.mdx";

/**
 * A tab per place the field runs. The code for each is a Snippet in snippets/anywhere.mdx. The
 * first tabs are what the packages and blocks support out of the box; the `diy` ones are for
 * everything else, built from the web components or from core.
 */
const tabs = [
  {
    id: "react",
    label: "React",
    icon: <BrandIcon path={siReact.path} className="size-4" />,
    file: "address-field.tsx",
    description: "Ustylede dele, der tager dine klasser, fx fra Tailwind.",
    docs: { page: "address-input" },
  },
  {
    id: "shadcn",
    label: "shadcn/ui",
    icon: <BrandIcon path={siShadcnui.path} className="size-4" />,
    file: "address-field.tsx",
    description: "Et stylet felt, du kopierer ind i components/ui og selv ejer.",
    docs: { page: "blocks/shadcn" },
  },
  {
    id: "antd",
    label: "Ant Design",
    icon: <BrandIcon path={siAntdesign.path} className="size-4" />,
    file: "address-field.tsx",
    description: "En AutoComplete, der virker som kontrol i et Form.Item.",
    docs: { page: "blocks/antd" },
  },
  {
    id: "html",
    label: "HTML",
    icon: <BrandIcon path={siHtml5.path} className="size-4" />,
    file: "index.html",
    description: "Webkomponenter fra et CDN, uden byggetrin.",
    docs: { page: "blocks/html" },
  },
  {
    id: "server",
    label: "Server",
    // Not Node's mark: the client runs in Bun, Deno and the browser too.
    icon: <Server className="size-4" />,
    file: "lookup.ts",
    description: "Den typede klient til KDS, i browseren eller på serveren.",
    docs: { page: "guides/client" },
  },
  {
    id: "frameworks",
    label: "Dit framework",
    // The marks say which, so the label fits the list; screen readers get them in words.
    srLabel: ", fx Vue, Svelte eller Angular",
    icon: <LogoStack paths={[siVuedotjs.path, siSvelte.path, siAngular.path]} />,
    file: "AddressField.vue",
    description: "Webkomponenterne i dit framework, her Vue. Tags og events er de samme overalt.",
    docs: { page: "guides/vanilla", hash: "in-a-framework" },
    diy: true,
  },
  {
    id: "core",
    label: "Dit eget UI",
    icon: <PencilRuler className="size-4" />,
    file: "address-field.ts",
    description: "Søgning, markør og opslag uden UI. Du tegner selv feltet.",
    docs: { page: "guides/vanilla", hash: "draw-the-field-yourself" },
    diy: true,
  },
] as const;

/** Several marks overlapping, each in a disc cut out of the tab behind it. */
function LogoStack({ paths }: { paths: readonly string[] }) {
  return (
    <span className="flex">
      {paths.map((path, index) => (
        <span
          key={path}
          className={cn(
            "grid size-5 place-items-center rounded-full bg-fd-muted ring-2 ring-fd-background group-aria-selected:ring-fd-accent",
            index > 0 && "-ms-1.5",
          )}
        >
          <BrandIcon path={path} className="size-3" />
        </span>
      ))}
    </span>
  );
}

const firstDiy = tabs.findIndex((tab) => "diy" in tab);

type TabId = (typeof tabs)[number]["id"];

const TabsContext = createContext<{ active: TabId; idPrefix: string }>({
  active: "react",
  idPrefix: "",
});

/** The longest snippet, in lines: every panel is this tall, so switching never moves the page. */
const PANEL_LINES = 24;

/** One tab's panel: what it is, a link to its docs, and the code. */
function Snippet({ id, children }: { id: TabId; children?: ReactNode }) {
  const { active, idPrefix } = use(TabsContext);
  const tab = tabs.find((entry) => entry.id === id);
  const [pre] = codeBlocks(children);
  if (!tab || !pre) return null;
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      hidden={active !== id}
      className="flex min-w-0 flex-col"
    >
      <div className="flex min-h-12 items-center justify-between gap-4 border-b px-4 py-2 text-sm">
        <p className="text-fd-muted-foreground">{tab.description}</p>
        <Link
          to="/docs/$"
          params={{ _splat: tab.docs.page }}
          hash={"hash" in tab.docs ? tab.docs.hash : undefined}
          className="inline-flex shrink-0 items-center gap-1 font-medium underline decoration-fd-primary underline-offset-4"
        >
          {/* The snippet is the smallest field; a block has the styled one, ready to copy. */}
          {tab.docs.page.startsWith("blocks/") ? "Se blokken" : "Dokumentation"}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
      <div className="flex h-10 items-center justify-between border-b ps-4 pe-2">
        <span className="font-mono text-xs text-fd-muted-foreground">{tab.file}</span>
        <CopyButton text={sourceOf(pre)} file={tab.file} />
      </div>
      <div
        className="overflow-auto py-3 font-mono text-[0.8125rem] leading-5"
        style={{ height: `calc(${PANEL_LINES} * 1.25rem + 1.5rem)` }}
      >
        <pre className={cn(pre.props.className, "landing-code m-0")} style={pre.props.style}>
          {pre.props.children}
        </pre>
      </div>
    </div>
  );
}

/** The same field in every stack the packages cover, as tabs: the list left, the code right. */
export function AnywhereSection() {
  const [active, setActive] = useState<TabId>("react");
  const idPrefix = useId();
  const tabRefs = useRef(new Map<TabId, HTMLButtonElement>());

  // Arrow keys move along the list in either direction, since it's a row on phones.
  function onKeyDown(event: KeyboardEvent, index: number) {
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length]!;
    setActive(tab.id);
    tabRefs.current.get(tab.id)?.focus();
  }

  return (
    <Section labelledBy="anywhere">
      <SectionHeader id="anywhere" eyebrow="Virker overalt" title="Samme felt, hvor du end bygger">
        <p>
          Klar til React, shadcn/ui, Ant Design og almindelig HTML. Bruger du Vue, Svelte, Angular
          eller noget helt andet, sætter du selv feltet sammen med webkomponenterne eller{" "}
          <code>@dk-address/core</code>. Søgningen, markøren og opslagene er de samme.
        </p>
      </SectionHeader>

      <div className="mt-10 grid gap-4 lg:mt-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="Hvor du bruger feltet"
            className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
          >
            {tabs.map((tab, index) => {
              const selected = tab.id === active;
              return (
                <Fragment key={tab.id}>
                  {/* Only a visual heading: a tablist holds tabs, and the panel says the rest. */}
                  {index === firstDiy && (
                    <span aria-hidden="true" className=" border-b hidden lg:block mx-2 my-2"></span>
                  )}
                  <button
                    ref={(element) => {
                      if (element) tabRefs.current.set(tab.id, element);
                      else tabRefs.current.delete(tab.id);
                    }}
                    type="button"
                    role="tab"
                    id={`${idPrefix}-tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`${idPrefix}-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(tab.id)}
                    onKeyDown={(event) => onKeyDown(event, index)}
                    className={cn(
                      // relative: the sr-only label is absolute, and must stay inside the
                      // scrolling row on phones instead of widening the page.
                      "group relative flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 text-start text-sm whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring",
                      selected
                        ? "bg-fd-accent font-medium text-fd-accent-foreground"
                        : "text-fd-muted-foreground hover:text-fd-foreground",
                    )}
                  >
                    {tab.label}
                    {"srLabel" in tab && <span className="sr-only">{tab.srLabel}</span>}
                    {/* After the label, so the labels line up whatever the marks' widths. */}
                    <span aria-hidden="true" className="ms-auto flex shrink-0">
                      {tab.icon}
                    </span>
                  </button>
                </Fragment>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border bg-fd-card">
          <TabsContext value={{ active, idPrefix }}>
            <AnywhereCode components={{ Snippet }} />
          </TabsContext>
        </div>
      </div>
    </Section>
  );
}
