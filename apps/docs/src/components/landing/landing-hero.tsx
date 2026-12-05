import type { Position } from "@dk-address/client";
import {
  AddressInput,
  useAddressInput,
  type Selection,
  type SuggestionType,
} from "@dk-address/react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, Search, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { codeBlocks, CopyButton, sourceOf } from "./code";
import HeroSnippet from "./snippets/hero.mdx";

/** Suggestions in the popup. */
const LIMIT = 8;
const PACKAGE = "@dk-address/react";

const typeLabels: Record<SuggestionType, string> = {
  streetName: "Vej",
  streetNameNumber: "Vej og nummer",
  street: "Vej",
  accessAddress: "Husnummer",
  address: "Adresse",
};

/** Press feedback for the call-to-action links: a strong ease-out, subtle scale. */
const pressable =
  "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring active:scale-[0.97]";

/** The window's panes: the code wider than the field. */
const columns = "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]";

export function LandingHero() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-16 pb-12 sm:px-6 lg:pt-24 lg:pb-16">
      <Link
        to="/blog/$slug"
        params={{ slug: "skift-fra-dawa" }}
        className="mb-6 inline-flex items-center gap-1.5 rounded-full border bg-fd-card px-3 py-1 text-sm text-fd-muted-foreground transition-colors duration-150 hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring"
      >
        DAWA er lukket. Sådan skifter du
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>

      {/* One column: the title, what it's built on, then the actions. */}
      <h1 className="text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.03em] text-pretty sm:text-6xl lg:text-[3.5rem]">
        Autocomplete til danske adresser
      </h1>
      <p className="mt-5 max-w-3xl text-base text-pretty text-fd-foreground/80 sm:text-lg">
        Bygget på KDS Adressevælger, der har afløst DAWA. Til React og som webkomponenter.
      </p>
      <div className="mt-8 flex flex-col items-start gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/docs/$"
            params={{ _splat: "quickstart" }}
            className={cn(
              pressable,
              "bg-fd-primary text-fd-primary-foreground hover:bg-fd-primary/90",
            )}
          >
            Kom i gang
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            to="/docs/$"
            params={{ _splat: "" }}
            // A solid fill like the primary's, no border: a faint border on a darker fill made
            // it look smaller than the primary button, at the same size.
            className={cn(
              pressable,
              "bg-fd-secondary text-fd-secondary-foreground hover:bg-fd-accent hover:text-fd-accent-foreground",
            )}
          >
            Læs dokumentation
          </Link>
        </div>
        {/* Nobody installs from a phone: there, the buttons are enough. */}
        <div className="hidden sm:block">
          <InstallCommand />
        </div>
      </div>

      {/* The code, and the field it makes, live. On phones the field comes first. */}
      <AddressInput limit={LIMIT}>
        <div
          className={cn(
            "mt-12 grid overflow-hidden rounded-2xl border bg-fd-card shadow-sm lg:mt-16",
            columns,
          )}
        >
          <div className="order-last min-w-0 border-t lg:order-first lg:border-t-0 lg:border-r">
            <HeroSnippet components={{ HeroCode }} />
          </div>
          <div className="flex min-w-0 flex-col">
            <p className="flex h-10 items-center gap-2 border-b px-4 text-xs text-fd-muted-foreground">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-fd-primary" />
              Prøv feltet
            </p>
            <div className="flex flex-1 flex-col justify-center p-5 sm:p-6">
              <AddressField />
              <SelectionReadout />
            </div>
          </div>
        </div>
      </AddressInput>
    </section>
  );
}

/** The code from snippets/hero.mdx, under a bar with its file name. */
function HeroCode({ file, children }: { file: string; children?: ReactNode }) {
  const [pre] = codeBlocks(children);
  if (!pre) return null;
  return (
    <>
      <div className="flex h-10 items-center justify-between border-b ps-4 pe-2">
        <span className="font-mono text-xs text-fd-muted-foreground">{file}</span>
        <CopyButton text={sourceOf(pre)} file={file} />
      </div>
      <div className="overflow-x-auto py-3 font-mono text-[0.8125rem] leading-5">
        <pre className={cn(pre.props.className, "landing-code m-0")} style={pre.props.style}>
          {pre.props.children}
        </pre>
      </div>
    </>
  );
}

function AddressField() {
  return (
    <div className="flex flex-col gap-2">
      <AddressInput.Label className="text-sm font-medium">Adresse</AddressInput.Label>
      {/* The popup lines up with the input, so the input is the visible box and the icon
          and clear button sit on top of it. */}
      <AddressInput.Control className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fd-muted-foreground"
        />
        {/* 16px text keeps iOS from zooming the page when the input gets focus. */}
        <AddressInput.Input
          placeholder="Start med et vejnavn, fx Vesterbrog"
          className="h-11 w-full rounded-lg border bg-fd-background pr-10 pl-9 text-base transition-shadow duration-150 outline-none placeholder:text-fd-muted-foreground focus:ring-2 focus:ring-fd-ring/40"
        />
        <AddressInput.Clear
          aria-label="Ryd adressen"
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
        >
          <X aria-hidden="true" className="size-4" />
        </AddressInput.Clear>
      </AddressInput.Control>
      {/* Invisible until it holds a suggestion or the no-results line, so the first search
          doesn't open an empty box. */}
      <AddressInput.Popup
        sideOffset={6}
        className="z-50 max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-auto rounded-lg border bg-fd-popover p-1 shadow-lg not-has-[[role=option],[data-slot=autocomplete-empty]:not(:empty)]:invisible"
      >
        <AddressInput.Status className="sr-only">
          {(status) => (status.loading ? "Søger…" : `${status.count} forslag`)}
        </AddressInput.Status>
        {/* Rendered even when it says nothing, so without empty:hidden its padding pushes the
            list down. */}
        <AddressInput.Empty className="px-2 py-1.5 text-sm text-fd-muted-foreground empty:hidden">
          {(empty) =>
            empty.empty && !empty.loading ? "Ingen adresser passer. Tjek stavningen." : null
          }
        </AddressInput.Empty>
        <AddressInput.List>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              className="flex items-baseline justify-between gap-4 rounded-md px-2 py-1.5 text-sm data-[highlighted]:bg-fd-accent data-[highlighted]:text-fd-accent-foreground"
            >
              <span className="truncate">{suggestion.label}</span>
              <span className="shrink-0 text-xs text-fd-muted-foreground">
                {typeLabels[suggestion.type]}
              </span>
            </AddressInput.Item>
          )}
        </AddressInput.List>
      </AddressInput.Popup>
      <GapHint />
    </div>
  );
}

/** Says what goes in the gap the caret was moved to. */
function GapHint() {
  const { state } = useAddressInput();
  const text =
    state.slot && !state.slot.text
      ? state.slot.kind === "houseNumber"
        ? "Skriv nu husnummeret."
        : "Skriv nu etage og dør, eller vælg herunder."
      : "";
  return (
    <p aria-live="polite" className="min-h-5 text-sm text-fd-muted-foreground">
      {text}
    </p>
  );
}

function positionOf(selection: Selection | null): Position | null {
  const details = selection?.details;
  if (!details) return null;
  return details.type === "address" ? details.accessAddress.position : details.position;
}

/** 724352.4 → "724 352", with thin spaces. */
function metres(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** What `onSelect` receives, so developers see the data they'd store. */
function SelectionReadout() {
  const { state } = useAddressInput();
  const { selection } = state;

  let body: ReactNode;
  if (!selection) {
    body = (
      <Placeholder>
        Vælg en vej og derefter et husnummer. Markøren venter, hvor hver del skal stå.
      </Placeholder>
    );
  } else if (selection.status === "loading") {
    body = <Placeholder>Slår {selection.suggestion.label} op…</Placeholder>;
  } else if (selection.status === "error" || !selection.details) {
    body = <Placeholder>KDS sendte ikke adressen. Vælg den igen for at prøve igen.</Placeholder>;
  } else {
    const { details } = selection;
    const building = details.type === "address" ? details.accessAddress : details;
    const position = positionOf(selection);
    const rows: [string, string | null][] = [
      ["id", details.id],
      ["postalCode", `${building.postalCode.code} ${building.postalCode.name}`],
      ["municipalityCode", building.municipalityCode],
      ["position", position ? `E ${metres(position.x)}, N ${metres(position.y)} (UTM 32N)` : null],
    ];
    body = (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-xs">
        {rows.map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="text-fd-muted-foreground">{key}</dt>
            <dd className="truncate">{value ?? "null"}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <div className="mt-4 border-t pt-4">
      <p className="mb-2 font-mono text-xs text-fd-muted-foreground">selection.details</p>
      {/* Fixed height, so the card doesn't jump when an address is picked. */}
      <div aria-live="polite" className="h-20">
        {body}
      </div>
    </div>
  );
}

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <p className="flex h-full items-center justify-center rounded-md border border-dashed px-4 text-center text-sm text-pretty text-fd-muted-foreground">
      {children}
    </p>
  );
}

const packageManagers = {
  npm: "npm i",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
} as const;

type PackageManager = keyof typeof packageManagers;

const PACKAGE_MANAGER_KEY = "dk-address:package-manager";

function isPackageManager(value: string | null): value is PackageManager {
  return value !== null && Object.hasOwn(packageManagers, value);
}

/** Choices made on this page, for when storage is blocked. */
let memoryChoice: PackageManager | null = null;
const choiceListeners = new Set<() => void>();

function readPackageManager(): PackageManager {
  try {
    const stored = localStorage.getItem(PACKAGE_MANAGER_KEY);
    if (isPackageManager(stored)) return stored;
  } catch {
    // Storage can be blocked; fall back to this page's choice.
  }
  return memoryChoice ?? "npm";
}

function subscribePackageManager(listener: () => void) {
  choiceListeners.add(listener);
  // Another tab picked a different one.
  window.addEventListener("storage", listener);
  return () => {
    choiceListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function choosePackageManager(next: PackageManager) {
  memoryChoice = next;
  try {
    localStorage.setItem(PACKAGE_MANAGER_KEY, next);
  } catch {
    // Not remembered across visits, but the switch still works.
  }
  for (const listener of choiceListeners) listener();
}

/** The visitor's last pick, remembered in this browser only. The server renders npm. */
function usePackageManager(): PackageManager {
  return useSyncExternalStore(subscribePackageManager, readPackageManager, () => "npm");
}

function InstallCommand() {
  const manager = usePackageManager();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  const command = `${packageManagers[manager]} ${PACKAGE}`;

  return (
    <div className="inline-flex h-10 max-w-full items-center gap-2 rounded-lg border bg-fd-card ps-1 pe-1 font-mono text-[0.8125rem] text-fd-muted-foreground">
      {/* Real radio buttons: arrow keys move between them, and only the checked one is a tab stop. */}
      <fieldset className="flex items-center">
        <legend className="sr-only">Pakkemanager</legend>
        {(Object.keys(packageManagers) as PackageManager[]).map((name) => (
          <label
            key={name}
            className="grid h-8 cursor-pointer place-items-center rounded-md px-2 hover:text-fd-foreground has-checked:bg-fd-accent has-checked:text-fd-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-fd-ring"
          >
            <input
              type="radio"
              name="package-manager"
              value={name}
              checked={manager === name}
              onChange={() => choosePackageManager(name)}
              className="sr-only"
            />
            {name}
          </label>
        ))}
      </fieldset>
      <span aria-hidden="true" className="h-5 w-px bg-fd-border" />
      {/* Wide enough for the longest command, so switching doesn't shift the buttons. */}
      <code className="min-w-[25ch] truncate text-fd-foreground">{command}</code>
      <button
        type="button"
        aria-label={copied ? "Kopieret" : `Kopiér ${command}`}
        onClick={() => {
          void navigator.clipboard.writeText(command).then(() => setCopied(true));
        }}
        className="grid size-8 place-items-center rounded-md transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-ring active:scale-[0.97]"
      >
        {copied ? (
          <Check aria-hidden="true" className="size-3.5" />
        ) : (
          <Copy aria-hidden="true" className="size-3.5" />
        )}
      </button>
    </div>
  );
}
