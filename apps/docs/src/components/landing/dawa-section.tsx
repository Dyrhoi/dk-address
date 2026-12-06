import { Check, LoaderCircle } from "lucide-react";
import { createContext, use, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { codeBlocks, diffLines, linesOf } from "./code";
import { Section, SectionHeader, SectionLink, SectionLinks } from "./section-header";
import DawaCode from "./snippets/dawa.mdx";
import { LoopToggle, useStepLoop } from "./use-loop";

/*
 * One timeline drives both panels: the field works on DAWA, stops when DAWA closes, the code
 * swaps to @dk-address/web, and the field carries on from where it stopped.
 */

type CodePhase = "before" | "mark" | "swap" | "after";

interface Row {
  label: string;
  type: string;
}

interface Frame {
  duration: number;
  /** The text before and after the caret. */
  text: [string, string];
  list?: { rows: Row[]; highlighted: number };
  status: "working" | "searching" | "closed" | "done";
  code: CodePhase;
  hint?: string;
  /** Fade the field out where it stands before the loop starts over. */
  hidden?: boolean;
}

const POSTCODE = ", 1620 København V";

/** One frame per keystroke, with each frame's other fields from `base`. */
function typing(from: string, to: string, base: Omit<Frame, "duration" | "text">, ms = 110) {
  const frames: Frame[] = [];
  for (let length = from.length + 1; length <= to.length; length++) {
    frames.push({ ...base, duration: ms, text: [to.slice(0, length), ""] });
  }
  return frames;
}

const dawaStreets: Row[] = [
  { label: "Vestergade", type: "" },
  { label: "Vesterbrogade", type: "" },
  { label: "Vestervej", type: "" },
];

const kdsStreets: Row[] = [
  { label: "Vesterbrogade 1620 København V", type: "Vej" },
  { label: "Vesterbrogade 1800 Frederiksberg C", type: "Vej" },
  { label: "Vesterbrogade 3250 Gilleleje", type: "Vej" },
];

const units: Row[] = [
  { label: "Vesterbrogade 28, st., 1620 København V", type: "Adresse" },
  { label: "Vesterbrogade 28, 1. tv, 1620 København V", type: "Adresse" },
  { label: "Vesterbrogade 28, 1. th, 1620 København V", type: "Adresse" },
];

const frames: Frame[] = [
  { duration: 500, text: ["", ""], status: "working", code: "before" },
  ...typing("", "Vest", { status: "working", code: "before" }),
  {
    duration: 800,
    text: ["Vest", ""],
    list: { rows: dawaStreets, highlighted: -1 },
    status: "working",
    code: "before",
  },
  // DAWA closes partway through the word: the list goes and nothing comes back.
  ...typing("Vest", "Vesterbro", { status: "searching", code: "before" }),
  { duration: 900, text: ["Vesterbro", ""], status: "searching", code: "before" },
  { duration: 1700, text: ["Vesterbro", ""], status: "closed", code: "before" },
  // The swap: the lines to remove light up, then give way to the new ones.
  { duration: 700, text: ["Vesterbro", ""], status: "closed", code: "mark" },
  { duration: 900, text: ["Vesterbro", ""], status: "working", code: "swap" },
  // The field carries on.
  ...typing("Vesterbro", "Vesterbrog", { status: "working", code: "after" }, 300),
  {
    duration: 1000,
    text: ["Vesterbrog", ""],
    list: { rows: kdsStreets, highlighted: 0 },
    status: "working",
    code: "after",
  },
  {
    duration: 1300,
    text: ["Vesterbrogade ", POSTCODE],
    list: {
      rows: [
        { label: "Vesterbrogade 1A, 1620 København V", type: "Husnummer" },
        { label: "Vesterbrogade 1B, 1620 København V", type: "Husnummer" },
        { label: "Vesterbrogade 2A, 1620 København V", type: "Husnummer" },
      ],
      highlighted: -1,
    },
    hint: "Skriv husnummeret",
    status: "working",
    code: "after",
  },
  {
    duration: 260,
    text: ["Vesterbrogade 2", POSTCODE],
    list: {
      rows: [
        { label: "Vesterbrogade 2A, 1620 København V", type: "Husnummer" },
        { label: "Vesterbrogade 2B, 1620 København V", type: "Husnummer" },
        { label: "Vesterbrogade 20, 1620 København V", type: "Husnummer" },
      ],
      highlighted: -1,
    },
    hint: "Skriv husnummeret",
    status: "working",
    code: "after",
  },
  {
    duration: 900,
    text: ["Vesterbrogade 28", POSTCODE],
    list: {
      rows: [{ label: "Vesterbrogade 28, 1620 København V", type: "Husnummer" }],
      highlighted: 0,
    },
    hint: "Skriv husnummeret",
    status: "working",
    code: "after",
  },
  {
    duration: 1300,
    text: ["Vesterbrogade 28, ", POSTCODE],
    list: { rows: units, highlighted: -1 },
    hint: "Skriv etage og dør",
    status: "working",
    code: "after",
  },
  {
    duration: 700,
    text: ["Vesterbrogade 28, ", POSTCODE],
    list: { rows: units, highlighted: 2 },
    hint: "Skriv etage og dør",
    status: "working",
    code: "after",
  },
  {
    duration: 2800,
    text: ["Vesterbrogade 28, 1. th", POSTCODE],
    status: "done",
    code: "after",
  },
];
frames.push({ ...frames[frames.length - 1]!, duration: 450, hidden: true });

/** The server renders the finished field next to the new code: the part people copy. */
const POSTER = frames.length - 2;
const durations = frames.map((frame) => frame.duration);

const CodePhaseContext = createContext<CodePhase>("after");

/** Gets the two code blocks from the MDX, and shows them as one diff in the current phase. */
function CodeDiff({ children }: { children?: ReactNode }) {
  const phase = use(CodePhaseContext);
  const [before, after] = codeBlocks(children);
  if (!before || !after) return null;
  const removed = linesOf(before);
  const added = linesOf(after);
  const lines = diffLines(removed, added);
  return (
    <pre
      className={cn(before.props.className, "landing-code landing-diff")}
      // As tall as the longer version, so the page under it doesn't move during the swap.
      style={{
        ...before.props.style,
        minHeight: `calc(${Math.max(removed.length, added.length)} * 1.25rem)`,
      }}
      data-phase={phase}
    >
      <code>
        {lines.map(({ op, line, key }) => (
          <span key={key} data-op={op} className="landing-diff-row">
            <span className="landing-diff-inner">{line}</span>
          </span>
        ))}
      </code>
    </pre>
  );
}

const statusText: Record<Frame["status"], string> = {
  working: "Virker",
  searching: "Søger…",
  closed: "DAWA svarer ikke",
  done: "Adresse valgt",
};

export function DawaSection() {
  const { step, ref, paused, setPaused, running } = useStepLoop(durations, POSTER);
  const frame = frames[step] ?? frames[POSTER]!;
  const dawa = frame.code === "before" || frame.code === "mark";

  return (
    <Section labelledBy="dawa">
      <div className="flex flex-col gap-10 lg:gap-12">
        <SectionHeader
          id="dawa"
          eyebrow="Kommer du fra DAWA?"
          title="Skift scriptet, og feltet virker igen"
        >
          <p>
            DAWA lukkede 1. oktober 2026, og <code>dawa-autocomplete2</code> giver ikke længere
            forslag. <code>@dk-address/web</code> er det samme felt som webkomponenter, hentet med
            ét script-tag. Ingen bundler, ingen React.
          </p>
          <SectionLinks>
            <SectionLink to="/blog/$slug" params={{ slug: "skift-fra-dawa" }}>
              Sådan skifter du fra DAWA
            </SectionLink>
            <SectionLink to="/docs/$" params={{ _splat: "guides/vanilla" }}>
              Feltet uden React
            </SectionLink>
          </SectionLinks>
        </SectionHeader>

        <figure
          ref={ref}
          data-running={running ? "" : undefined}
          className="landing-loop relative m-0 grid overflow-hidden rounded-2xl border bg-fd-card lg:grid-cols-[minmax(0,1fr)_22rem]"
        >
          {/* The code, as it changes from DAWA's component to the web component. */}
          <div className="min-w-0">
            <div className="flex h-10 items-center justify-between gap-3 border-b px-4 text-xs">
              <span className="font-mono text-fd-muted-foreground">index.html</span>
              <span className="grid font-mono">
                <span
                  className="col-start-1 row-start-1 text-end text-fd-muted-foreground transition-opacity duration-200"
                  style={{ opacity: dawa ? 1 : 0 }}
                >
                  dawa-autocomplete2
                </span>
                <span
                  className="col-start-1 row-start-1 text-end text-fd-primary transition-opacity duration-200"
                  style={{ opacity: dawa ? 0 : 1 }}
                >
                  @dk-address/web
                </span>
              </span>
            </div>
            <CodePhaseContext value={frame.code}>
              <div className="overflow-x-auto py-3 font-mono text-[0.75rem] leading-5">
                <DawaCode components={{ CodeDiff }} />
              </div>
            </CodePhaseContext>
          </div>

          {/* The field in a page, playing along. Not something to type in. */}
          <div
            aria-hidden="true"
            className="pointer-events-none flex flex-col border-t bg-fd-background/60 select-none lg:border-t-0 lg:border-l"
          >
            <div className="flex h-10 items-center gap-2 border-b px-4 text-xs text-fd-muted-foreground">
              <span
                className={cn(
                  "size-2 rounded-full transition-colors duration-200",
                  frame.status === "closed"
                    ? "bg-red-500"
                    : frame.status === "searching"
                      ? "bg-amber-500"
                      : "bg-emerald-500",
                )}
              />
              {statusText[frame.status]}
            </div>
            <div
              className="relative flex h-[13.5rem] w-full max-w-lg flex-col gap-2 p-4 lg:h-auto lg:flex-1"
              style={{ opacity: frame.hidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
            >
              {/* The hint goes next to the label, since the open list covers what's under the input. */}
              <p className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">Adresse</span>
                <span className="truncate text-xs text-fd-muted-foreground">{frame.hint}</span>
              </p>
              <div
                className={cn(
                  "flex h-10 items-center rounded-lg border bg-fd-background px-3 text-sm whitespace-pre transition-[border-color,box-shadow] duration-200",
                  frame.status === "done"
                    ? "border-fd-primary"
                    : "border-fd-ring/60 shadow-[0_0_0_3px] shadow-fd-ring/15",
                )}
              >
                <span className="min-w-0 truncate">
                  {frame.text[0]}
                  {frame.status !== "done" && (
                    <span className="landing-caret -mx-px inline-block h-[1.1em] w-px translate-y-[0.2em] bg-fd-foreground" />
                  )}
                  {frame.text[1]}
                </span>
                {frame.status === "searching" && (
                  <LoaderCircle className="ms-auto size-3.5 shrink-0 text-fd-muted-foreground motion-safe:animate-spin" />
                )}
                {frame.status === "done" && (
                  <Check
                    className="ms-auto size-4 shrink-0 text-fd-primary motion-safe:animate-pin-drop"
                    strokeWidth={2.5}
                  />
                )}
              </div>
              <p className="min-h-4 text-xs text-fd-muted-foreground">
                {frame.status === "closed" && "Ingen forslag. Feltet venter på DAWA."}
              </p>
              {frame.status === "done" && (
                <pre className="landing-fade-in m-0 w-fit rounded-lg border border-dashed px-3 py-2 font-mono text-[0.6875rem] leading-5 whitespace-pre-wrap text-fd-muted-foreground">
                  <span className="text-fd-foreground">addressselect</span>
                  {"\n"}floor: &quot;1&quot;, door: &quot;th&quot;
                  {"\n"}postal.code: &quot;1620&quot;
                </pre>
              )}
              {/* The list opens over the hint, under the input. */}
              <ul
                className="landing-popup-html absolute inset-x-4 top-[5.625rem] m-0 list-none rounded-lg border bg-fd-popover p-1 shadow-lg"
                style={{
                  opacity: frame.list ? 1 : 0,
                  transform: frame.list ? "none" : "translateY(-4px) scale(0.98)",
                  transition: "opacity 150ms ease-out, transform 200ms var(--ease-strong-out)",
                }}
              >
                {(frame.list?.rows ?? []).map((row, index) => (
                  <li
                    key={row.label}
                    className={cn(
                      "flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-xs",
                      index === frame.list?.highlighted && "bg-fd-accent text-fd-accent-foreground",
                    )}
                  >
                    <span className="truncate">{row.label}</span>
                    {row.type && (
                      <span className="shrink-0 text-[0.6875rem] text-fd-muted-foreground">
                        {row.type}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <LoopToggle
            paused={paused}
            onPausedChange={setPaused}
            className="absolute right-3 bottom-3"
          />
          <figcaption className="sr-only">
            Et adressefelt med dawa-autocomplete2 giver forslag, indtil DAWA lukker midt i et ord.
            Koden skiftes til @dk-address/web: script-tagget får en ny adresse, inputtet bliver til
            dk-address-elementer, og select bliver til eventet addressselect. Derefter virker feltet
            igen, fra vejnavn til etage og dør.
          </figcaption>
        </figure>
      </div>
    </Section>
  );
}
