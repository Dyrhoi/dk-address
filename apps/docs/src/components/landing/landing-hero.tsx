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
import { Check, Copy, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DenmarkMap, distinctPlaces, type MapPoint } from "./denmark-map";

/** Suggestions in the popup, and the most we look up positions for. */
const LIMIT = 8;
const INSTALL = "bun add @dk-address/react";
/** The input's border beam runs at least one lap, so a fast search still shows it. */
/** The field's border beam keeps running this long after the search, while markers fly out. */
const BEAM_LINGER_MS = 900;

const typeLabels: Record<SuggestionType, string> = {
  streetName: "Street",
  streetNameNumber: "Street and number",
  street: "Street",
  accessAddress: "Building",
  address: "Address",
};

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
  const { points, lookingUp } = useSuggestionPoints(state.open ? state.suggestions : []);
  const beam = useLinger(state.status === "loading" || lookingUp, BEAM_LINGER_MS);

  return (
    // overflow-clip, not hidden: a hidden section scrolls itself when the popup opens.
    <section className="relative isolate flex flex-1 overflow-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="landing-glow absolute top-1/2 left-[62%] size-[58rem] -translate-x-1/2 -translate-y-1/2 max-lg:top-[72%] max-lg:left-1/2" />
        <div className="landing-vignette absolute inset-0" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-8 px-6 py-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:py-6">
        {/* Phones: the column dissolves so the map sits between the field and the actions,
            right under a pick. Desktop: one column on the left, the map on the right. */}
        <div className="contents lg:flex lg:flex-col">
          <div className="flex flex-col">
            <h1 className="text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-fd-foreground sm:text-6xl">
              Danish addresses, from street to door.
            </h1>
            <p className="mt-5 max-w-[30rem] text-[1.0625rem] leading-relaxed text-pretty text-fd-muted-foreground">
              dk-address is a headless React address field for KDS Adressevælger, the replacement
              for DAWA&apos;s autocomplete. Type an address and see where it lands.
            </p>

            <AddressField beam={beam} onHighlight={setHighlighted} />
            <SelectionReadout />
          </div>

          <div className="order-last flex flex-wrap items-center gap-3 lg:order-none lg:mt-8">
            <Link
              to="/docs/$"
              params={{ _splat: "quickstart" }}
              className="inline-flex h-10 items-center rounded-full bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_6px_16px_-6px_var(--color-brand-to)] transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring"
            >
              Read the quickstart
            </Link>
            <InstallCommand />
          </div>
        </div>

        <SuggestionMap points={points} highlighted={highlighted} />
      </div>
    </section>
  );
}

function AddressField({
  beam,
  onHighlight,
}: {
  /** Run the light around the border: KDS is searching or placing the suggestions. */
  beam: boolean;
  onHighlight: (key: string | null) => void;
}) {
  // The highlighted suggestion lives in ui-sdk, so read it from the items' data-highlighted.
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
    <div className="mt-9">
      <AddressInput.Label className="sr-only">Address</AddressInput.Label>
      <AddressInput.Control
        data-beam={beam ? "" : undefined}
        className="landing-beam group flex h-13 items-center gap-3 rounded-2xl border bg-fd-background/85 px-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_12px_32px_-14px_rgb(70_35_15/0.28)] backdrop-blur-md transition-[border-color,box-shadow] focus-within:border-fd-primary/60 focus-within:ring-4 focus-within:ring-fd-primary/15 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_12px_32px_-14px_rgb(0_0_0/0.6)]"
      >
        <Search
          aria-hidden="true"
          className="size-4.5 shrink-0 text-fd-muted-foreground transition-colors group-data-[beam]:text-fd-primary"
        />
        <AddressInput.Input
          placeholder="Try Vesterbrogade 28"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-fd-muted-foreground/80"
        />
        <AddressInput.Clear
          aria-label="Clear"
          className="-me-1.5 grid size-7 shrink-0 place-items-center rounded-full text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
        >
          <X aria-hidden="true" className="size-4" />
        </AddressInput.Clear>
      </AddressInput.Control>
      <AddressInput.Popup
        sideOffset={8}
        className="z-50 max-h-[min(22rem,var(--available-height))] w-(--anchor-width) overflow-auto rounded-2xl border bg-fd-popover/95 p-1.5 shadow-[0_24px_48px_-16px_rgb(40_20_10/0.3)] backdrop-blur-xl dark:shadow-[0_24px_48px_-16px_rgb(0_0_0/0.7)]"
      >
        <AddressInput.Empty className="px-3 py-2 text-sm text-fd-muted-foreground">
          {(empty) =>
            empty.empty && !empty.loading ? "No addresses match. Check the spelling." : null
          }
        </AddressInput.Empty>
        <AddressInput.List ref={trackHighlight}>
          {(suggestion) => (
            <AddressInput.Item
              suggestion={suggestion}
              data-suggestion-key={suggestionKey(suggestion)}
              className="flex items-baseline justify-between gap-4 rounded-xl px-3 py-2 text-sm data-[highlighted]:bg-fd-accent data-[highlighted]:text-fd-accent-foreground"
            >
              <span className="truncate">{suggestion.label}</span>
              <span className="shrink-0 text-xs text-fd-muted-foreground">
                {typeLabels[suggestion.type]}
              </span>
            </AddressInput.Item>
          )}
        </AddressInput.List>
      </AddressInput.Popup>
    </div>
  );
}

/** `active`, staying on for `ms` after it turns off. */
function useLinger(active: boolean, ms: number): boolean {
  const [lingering, setLingering] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setLingering(true);
  }
  useEffect(() => {
    if (!lingering) return;
    const timer = setTimeout(() => setLingering(false), ms);
    return () => clearTimeout(timer);
  }, [lingering, ms]);
  return active || lingering;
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
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function SelectionReadout() {
  const { state } = useAddressInput();
  const { selection } = state;
  const position = positionOf(selection);

  let content;
  if (selection?.status === "loading") {
    content = <p className="text-fd-muted-foreground">Looking up {selection.suggestion.label}…</p>;
  } else if (selection?.status === "error") {
    content = (
      <p className="text-fd-muted-foreground">
        KDS didn&apos;t return the details for this address. Pick it again to retry.
      </p>
    );
  } else if (selection?.details) {
    content = (
      <>
        <p className="font-medium text-fd-foreground">{selection.details.label}</p>
        <p className="text-fd-muted-foreground tabular-nums">
          {position ? (
            <>
              E {metres(position.x)} m, N {metres(position.y)} m{" "}
              <span className="text-fd-muted-foreground/70">in ETRS89 / UTM 32N</span>
            </>
          ) : (
            "KDS has no position for this address."
          )}
        </p>
      </>
    );
  } else {
    content = (
      <p className="text-fd-muted-foreground">
        Pick a street, then a house number. The caret waits where each part goes.
      </p>
    );
  }

  return (
    <div aria-live="polite" className="mt-4 min-h-12 text-sm leading-6">
      {content}
    </div>
  );
}

function InstallCommand() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="inline-flex h-10 items-center gap-1 rounded-full border bg-fd-background/60 ps-4 pe-1 font-mono text-[0.8125rem] text-fd-muted-foreground backdrop-blur">
      <code>{INSTALL}</code>
      <button
        type="button"
        aria-label={copied ? "Copied" : "Copy install command"}
        onClick={() => {
          void navigator.clipboard.writeText(INSTALL).then(() => setCopied(true));
        }}
        className="grid size-8 place-items-center rounded-full hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-ring"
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
      ? { key: suggestionKey(state.selection.suggestion), x: position.x, y: position.y }
      : null;
  const label = pin
    ? `Map of Denmark marking ${state.selection?.details?.label ?? "the picked address"}`
    : "Map of Denmark";
  const places = distinctPlaces(points).length;
  let caption = null;
  if (!pin && points.length > 0) {
    const suggestions = `${points.length} ${points.length === 1 ? "suggestion" : "suggestions"}`;
    caption = places > 1 ? `${suggestions} in ${places} places` : `${suggestions} on the map`;
  }

  return (
    <figure
      aria-label={label}
      className="relative mx-auto w-full max-w-[22rem] sm:max-w-[30rem] lg:max-w-none"
    >
      <DenmarkMap
        points={pin ? [] : points}
        highlighted={highlighted}
        pin={pin}
        className="h-auto w-full lg:max-h-[min(calc(100svh-10rem),44rem)]"
      />
      <figcaption className="mt-2 h-5 text-center text-xs text-fd-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}
