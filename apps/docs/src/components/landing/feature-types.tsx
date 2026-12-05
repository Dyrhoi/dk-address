import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { Stage, useStepLoop } from "./use-loop";

/*
 * The provider underneath changes, from DAWA to KDS to whatever comes next, and the type your
 * code reads stays the same.
 */

type Provider = "dawa" | "kds" | "next";

/**
 * `selection.details`, as your code reads it, next to what each provider calls the same
 * thing. The field names are DAWA's and KDS', as in the "Skift fra DAWA" post's table.
 */
const rows: {
  field: string;
  value?: string;
  /** Nested under accessAddress. */
  nested?: boolean;
  names: Record<Provider, string>;
  /** Indented under KDS' husnummer. */
  kdsNested?: boolean;
}[] = [
  { field: "floor", value: '"1"', names: { dawa: "etage", kds: "etagebetegnelse", next: "" } },
  { field: "door", value: '"th"', names: { dawa: "dør", kds: "doerbetegnelse", next: "" } },
  { field: "accessAddress", names: { dawa: "", kds: "husnummer", next: "" } },
  {
    field: "streetName",
    value: '"Vesterbrogade"',
    nested: true,
    names: { dawa: "vejnavn", kds: "vejnavn", next: "" },
    kdsNested: true,
  },
  {
    field: "houseNumber",
    value: '"28"',
    nested: true,
    names: { dawa: "husnr", kds: "husnummertekst", next: "" },
    kdsNested: true,
  },
  {
    field: "postalCode.code",
    value: '"1620"',
    nested: true,
    names: { dawa: "postnr", kds: "postnummer.postnr", next: "" },
    kdsNested: true,
  },
];

const providers: Record<Provider, string> = {
  dawa: "DAWA",
  kds: "KDS Adressevælger",
  next: "Næste udbyder?",
};

interface Frame {
  duration: number;
  provider: Provider;
  /** DAWA, struck through. */
  closed?: boolean;
  /** The type side says it didn't change. */
  unchanged?: boolean;
  hidden?: boolean;
}

const frames: Frame[] = [
  { duration: 1800, provider: "dawa" },
  { duration: 1300, provider: "dawa", closed: true },
  { duration: 2600, provider: "kds", unchanged: true },
  { duration: 2400, provider: "next", unchanged: true },
  { duration: 450, provider: "next", unchanged: true, hidden: true },
];

/** KDS, with the type side unchanged: what the feature says, as a still. */
const POSTER = 2;
const durations = frames.map((frame) => frame.duration);

export function TypesVisual() {
  const { step, ref, paused, setPaused, running } = useStepLoop(durations, POSTER);
  const frame = frames[step] ?? frames[POSTER]!;

  return (
    <Stage stageRef={ref} paused={paused} onPausedChange={setPaused} running={running}>
      <figure
        className="pointer-events-none m-0 px-3 pt-6 pb-12 select-none sm:px-8"
        style={{ opacity: frame.hidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
      >
        <div
          aria-hidden="true"
          className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)] gap-x-3 rounded-lg border bg-fd-background font-mono text-[0.6875rem] leading-6 sm:text-xs"
        >
          {/* The headers: who answers, and what your code reads. */}
          <div className="relative col-span-1 flex h-10 items-center border-b ps-3">
            <span className="grid">
              {(Object.keys(providers) as Provider[]).map((provider) => (
                <span
                  key={provider}
                  className={cn(
                    "relative col-start-1 row-start-1 w-fit truncate rounded-md border px-1.5 leading-5 transition-opacity duration-200 ease-out",
                    provider === "next" && "border-dashed text-fd-muted-foreground",
                    provider === "kds" && "border-fd-primary/40 text-fd-primary",
                  )}
                  style={{ opacity: frame.provider === provider ? 1 : 0 }}
                >
                  {providers[provider]}
                  {provider === "dawa" && (
                    <span
                      className="absolute inset-x-1 top-1/2 h-px origin-left bg-current"
                      style={{
                        transform: frame.closed ? "scaleX(1)" : "scaleX(0)",
                        transition: "transform 250ms var(--ease-strong-out)",
                      }}
                    />
                  )}
                </span>
              ))}
            </span>
            <span
              className="ms-2 text-fd-muted-foreground transition-opacity duration-200"
              style={{ opacity: frame.closed ? 1 : 0 }}
            >
              lukket
            </span>
          </div>
          <div className="h-10 border-b" />
          <div className="flex h-10 items-center justify-between gap-2 border-b pe-3">
            <span className="truncate">
              <span className="text-fd-muted-foreground">details:</span> Address
            </span>
            <span
              className="flex shrink-0 items-center gap-1 rounded-md bg-fd-primary/10 px-1.5 leading-5 text-fd-primary"
              style={{
                opacity: frame.unchanged ? 1 : 0,
                transform: frame.unchanged ? "none" : "scale(0.96)",
                transition: "opacity 200ms ease-out, transform 200ms var(--ease-strong-out)",
              }}
            >
              <Check className="size-3" strokeWidth={2.5} />
              uændret
            </span>
          </div>

          {rows.map((row, index) => (
            <Row key={row.field} row={row} index={index} frame={frame} />
          ))}
          <div className="col-span-3 h-2" />
        </div>
      </figure>
      <figcaption className="sr-only">
        Adressens felter, som din kode læser dem: floor, door og accessAddress med streetName,
        houseNumber og postnummer. Ved siden af står, hvad DAWA kaldte dem, og hvad KDS kalder dem.
        DAWA lukker, KDS overtager, og typen i din kode er uændret.
      </figcaption>
    </Stage>
  );
}

function Row({ row, index, frame }: { row: (typeof rows)[number]; index: number; frame: Frame }) {
  return (
    <>
      {/* What the provider calls it: the names swap, row by row, top to bottom. */}
      <span
        className="grid ps-3 transition-opacity duration-200"
        style={{ opacity: frame.closed ? 0.4 : 1 }}
      >
        {(Object.keys(providers) as Provider[]).map((provider) => (
          <span
            key={provider}
            className={cn(
              "col-start-1 row-start-1 truncate text-fd-muted-foreground",
              provider === "kds" && row.kdsNested && "ps-3",
            )}
            style={{
              opacity: frame.provider === provider ? 1 : 0,
              transition: `opacity 200ms ease-out ${index * 40}ms`,
            }}
          >
            {provider === "next" ? "···" : row.names[provider] || " "}
          </span>
        ))}
      </span>
      {/* Only where the provider has a field for it: DAWA had no husnummer to group by. */}
      <span
        className="text-fd-muted-foreground/50"
        style={{
          opacity: frame.provider === "next" || row.names[frame.provider] ? 1 : 0,
          transition: `opacity 200ms ease-out ${index * 40}ms`,
        }}
      >
        <ArrowRight className="size-3 translate-y-1.5" />
      </span>
      {/* Your side never moves. */}
      <span className={cn("truncate pe-3", row.nested && "ps-3")}>
        {row.field}
        {row.value ? (
          <>
            <span className="text-fd-muted-foreground">:</span>{" "}
            <span className="hidden text-fd-primary sm:inline">{row.value}</span>
          </>
        ) : (
          <span className="text-fd-muted-foreground">: {"{"}</span>
        )}
      </span>
    </>
  );
}
