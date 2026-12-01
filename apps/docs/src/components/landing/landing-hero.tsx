import {
  createClient,
  isAbortError,
  type AccessAddressSuggestion,
  type AddressSuggestion,
  type Position,
  type Street,
  type StreetSuggestion,
} from "@dk-address/client";
import {
  AddressInput,
  suggestionKey,
  useAddressInput,
  type Selection,
  type Suggestion,
  type SuggestionType,
} from "@dk-address/react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { DenmarkMap, distinctPlaces, type MapPoint } from "./denmark-map";

/** Suggestions in the popup, and the most we look up positions for. */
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

export function LandingHero() {
  return (
    <AddressInput limit={LIMIT}>
      <Hero />
    </AddressInput>
  );
}

function Hero() {
  const { state } = useAddressInput();
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const { points } = useSuggestionPoints(state.open ? state.suggestions : []);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-16 pb-12 sm:px-6 lg:pt-28 lg:pb-16">
      {/* A wide headline, then the subline on the left and the actions on the right. */}
      <Link
        to="/blog/$slug"
        params={{ slug: "skift-fra-dawa" }}
        className="mb-6 inline-flex items-center gap-1.5 rounded-full border bg-fd-card px-3 py-1 text-sm text-fd-muted-foreground transition-colors duration-150 hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring"
      >
        DAWA er lukket. Sådan skifter du
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>
      <h1 className="max-w-4xl text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-6xl lg:text-[3.5rem]">
        Adresse-autocomplete til KDS Adressevælger
      </h1>
      <div className="mt-6 flex flex-col gap-6 lg:mt-8 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-xl text-base text-pretty text-fd-muted-foreground sm:text-lg lg:max-w-md">
          KDS Adressevælger har afløst DAWA&apos;s autocomplete.{" "}
          <span className="whitespace-nowrap">dk-address</span> gør den til et dansk adressefelt i
          React, fra vejnavn til etage og dør.
        </p>
        <div className="flex flex-wrap items-center gap-3 lg:justify-end">
          <InstallCommand />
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
        </div>
      </div>

      {/* Field and map side by side, so the open list never covers the markers. */}
      <div className="mt-12 grid lg:mt-16 overflow-hidden rounded-2xl border bg-fd-card shadow-sm md:grid-cols-[minmax(0,1fr)_17rem] lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="p-5 sm:p-6">
          <AddressField onHighlight={setHighlighted} />
          <SelectionReadout />
        </div>
        <div className="relative isolate border-t bg-fd-background/50 p-5 md:border-t-0 md:border-l">
          <div aria-hidden="true" className="landing-dot-grid absolute inset-0 -z-10" />
          <SuggestionMap points={points} highlighted={highlighted} />
        </div>
      </div>
    </section>
  );
}

function AddressField({ onHighlight }: { onHighlight: (key: string | null) => void }) {
  // The highlighted suggestion isn't in the store, so read it from the items' data-highlighted.
  const trackHighlight = useCallback(
    (list: HTMLElement | null) => {
      if (!list) return;
      const read = () =>
        onHighlight(
          list.querySelector<HTMLElement>("[data-highlighted]")?.dataset.suggestionKey ?? null,
        );
      const observer = new MutationObserver(read);
      observer.observe(list, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-highlighted"],
      });
      read();
      return () => {
        observer.disconnect();
        onHighlight(null);
      };
    },
    [onHighlight],
  );

  return (
    <div className="flex flex-col gap-2">
      <AddressInput.Label className="text-sm font-medium">Prøv en adresse</AddressInput.Label>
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
      <AddressInput.Popup
        sideOffset={6}
        className="z-50 max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-auto rounded-lg border bg-fd-popover p-1 shadow-lg"
      >
        <AddressInput.Status className="sr-only">
          {(status) => (status.loading ? "Søger…" : `${status.count} forslag`)}
        </AddressInput.Status>
        <AddressInput.Empty className="px-2 py-1.5 text-sm text-fd-muted-foreground">
          {(empty) =>
            empty.empty && !empty.loading ? "Ingen adresser passer. Tjek stavningen." : null
          }
        </AddressInput.Empty>
        <AddressInput.List ref={trackHighlight}>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              data-suggestion-key={suggestionKey(suggestion)}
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
      <p className="mb-2 font-mono text-xs text-fd-muted-foreground">onSelect(selection.details)</p>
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

// ---- Positions for the suggestions on the map ----

/** Suggestions KDS can place: they have an id to look up. Street names without a postal area can't. */
type PlaceableSuggestion = AddressSuggestion | AccessAddressSuggestion | StreetSuggestion;

const client = createClient();
/** Keyed by suggestion key; `null` when KDS has no position. Shared across renders. */
const positions = new Map<string, Position | null>();

/** The middle vertex of a street's line, close enough to its middle at map scale. */
function streetPosition(street: Street): Position | null {
  const vertices = street.geometry?.coordinates.flat() ?? [];
  const middle = vertices[Math.floor(vertices.length / 2)];
  return middle ? { x: middle[0], y: middle[1], crs: "EPSG:25832" } : null;
}

async function lookUpPositions(suggestions: PlaceableSuggestion[], signal: AbortSignal) {
  const ids = (type: PlaceableSuggestion["type"]) =>
    suggestions.filter((suggestion) => suggestion.type === type).map((suggestion) => suggestion.id);
  // Addresses and buildings take one request per kind. Streets have no batch lookup in
  // KDS, so each takes its own (about 5 KB).
  const [addresses, accessAddresses, streets] = await Promise.all([
    client.getAddresses(ids("address"), { signal }),
    client.getAccessAddresses(ids("accessAddress"), { signal }),
    Promise.all(ids("street").map((id) => client.getStreet(id, { signal }))),
  ]);
  for (const address of addresses)
    positions.set(`address:${address.id}`, address.accessAddress.position);
  for (const accessAddress of accessAddresses)
    positions.set(`accessAddress:${accessAddress.id}`, accessAddress.position);
  for (const street of streets) {
    if (street) positions.set(`street:${street.id}`, streetPosition(street));
  }
  for (const suggestion of suggestions) {
    const key = suggestionKey(suggestion);
    if (!positions.has(key)) positions.set(key, null);
  }
}

function isPlaceable(suggestion: Suggestion): suggestion is PlaceableSuggestion {
  return (
    suggestion.type === "address" ||
    suggestion.type === "accessAddress" ||
    suggestion.type === "street"
  );
}

/** Positions of the suggestions KDS can place, looked up once the list settles. */
function useSuggestionPoints(suggestions: readonly Suggestion[]): {
  points: MapPoint[];
  lookingUp: boolean;
} {
  // Bumped when the cache fills in, to render the new positions.
  const [, setLookups] = useState(0);
  const placeable = useMemo(() => suggestions.filter(isPlaceable).slice(0, LIMIT), [suggestions]);

  useEffect(() => {
    const missing = placeable.filter((suggestion) => !positions.has(suggestionKey(suggestion)));
    if (missing.length === 0) return;
    const controller = new AbortController();
    // Wait for typing to settle, so only the list someone stops on is looked up.
    const timer = setTimeout(() => {
      lookUpPositions(missing, controller.signal).then(
        () => setLookups((count) => count + 1),
        (error: unknown) => {
          if (isAbortError(error)) return;
          console.warn("Could not look up suggestion positions", error);
          // Leave them off the map rather than retrying on every render.
          for (const suggestion of missing) positions.set(suggestionKey(suggestion), null);
          setLookups((count) => count + 1);
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [placeable]);

  const points = placeable.flatMap((suggestion) => {
    const key = suggestionKey(suggestion);
    const position = positions.get(key);
    return position ? [{ key, x: position.x, y: position.y }] : [];
  });
  // Every uncached suggestion has a lookup waiting or running.
  const lookingUp = placeable.some((suggestion) => !positions.has(suggestionKey(suggestion)));

  // Until a new list is placed, keep showing the last one, so the map doesn't blank out
  // between searches.
  const [settled, setSettled] = useState<MapPoint[]>([]);
  const signature = points.map((point) => point.key).join("|");
  if (!lookingUp && signature !== settled.map((point) => point.key).join("|")) {
    setSettled(points);
  }
  return { points: lookingUp ? settled : points, lookingUp };
}

function SuggestionMap({
  points,
  highlighted,
}: {
  points: MapPoint[];
  highlighted: string | null;
}) {
  const { state } = useAddressInput();
  const position = positionOf(state.selection);
  const pin =
    position && state.selection
      ? {
          key: suggestionKey(state.selection.suggestion),
          x: position.x,
          y: position.y,
        }
      : null;
  const label = pin
    ? `Map of Denmark marking ${state.selection?.details?.label ?? "the picked address"}`
    : "Map of Denmark showing where the suggestions are";
  const places = distinctPlaces(points).length;
  let caption = "Suggestions show on the map as you type.";
  if (pin) {
    caption = "The picked address.";
  } else if (points.length > 0) {
    const suggestions = `${points.length} ${points.length === 1 ? "suggestion" : "suggestions"}`;
    caption = places > 1 ? `${suggestions} in ${places} places` : `${suggestions} in one place`;
  }

  return (
    <figure aria-label={label}>
      <DenmarkMap
        points={pin ? [] : points}
        highlighted={highlighted}
        pin={pin}
        className="mx-auto h-56 w-auto"
      />
      <figcaption className="mt-1 h-4 text-center text-xs text-fd-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}
