import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { Stage, useStepLoop } from "./use-loop";

/** A suggestion in the list, and the kind of thing it is. */
interface Row {
  label: string;
  type: string;
}

interface Frame {
  duration: number;
  /** The text before and after the caret. */
  text: [string, string];
  /** The part the caret is waiting for, shown over it. */
  gap?: string;
  list?: { rows: Row[]; highlighted: number };
  done?: boolean;
  /** Fade out where it stands, so nothing jumps back to the start. */
  hidden?: boolean;
}

const POSTCODE = ", 1620 København V";

const streets: Row[] = [
  { label: "Vesterbrogade 1620 København V", type: "Vej" },
  { label: "Vesterbrogade 1800 Frederiksberg C", type: "Vej" },
  { label: "Vesterbrogade 3250 Gilleleje", type: "Vej" },
];
const houseNumbers = (...numbers: string[]): Row[] =>
  numbers.map((number) => ({ label: `Vesterbrogade ${number}${POSTCODE}`, type: "Husnummer" }));
const units: Row[] = ["st.", "1. tv", "1. th"].map((unit) => ({
  label: `Vesterbrogade 28, ${unit}${POSTCODE}`,
  type: "Adresse",
}));

/** One frame per keystroke, each with the rest from `base`. */
function typing(to: string, base: Omit<Frame, "duration" | "text">, ms = 90) {
  return Array.from(to, (_, index) => ({
    ...base,
    duration: ms,
    text: [to.slice(0, index + 1), ""] as [string, string],
  }));
}

const frames: Frame[] = [
  { duration: 600, text: ["", ""] },
  ...typing("Vesterbrog", {}),
  { duration: 900, text: ["Vesterbrog", ""], list: { rows: streets, highlighted: 0 } },
  // Pick the street: the rest of the address comes in after the caret, which waits in the gap.
  {
    duration: 1800,
    text: ["Vesterbrogade ", POSTCODE],
    gap: "husnummer",
    list: { rows: houseNumbers("1A", "1B", "2A"), highlighted: -1 },
  },
  {
    duration: 450,
    text: ["Vesterbrogade 2", POSTCODE],
    gap: "husnummer",
    list: { rows: houseNumbers("2A", "2B", "20"), highlighted: -1 },
  },
  {
    duration: 900,
    text: ["Vesterbrogade 28", POSTCODE],
    gap: "husnummer",
    list: { rows: houseNumbers("28"), highlighted: 0 },
  },
  // Pick 28: the caret moves on to the floor and door.
  {
    duration: 1600,
    text: ["Vesterbrogade 28, ", POSTCODE],
    gap: "etage og dør",
    list: { rows: units, highlighted: -1 },
  },
  {
    duration: 700,
    text: ["Vesterbrogade 28, ", POSTCODE],
    gap: "etage og dør",
    list: { rows: units, highlighted: 2 },
  },
  { duration: 2600, text: ["Vesterbrogade 28, 1. th", POSTCODE], done: true },
];
frames.push({ ...frames[frames.length - 1]!, duration: 450, hidden: true });

/** The frame the server renders and the loop starts from: the caret waiting in the gap. */
const POSTER = frames.findIndex((frame) => frame.gap);
const durations = frames.map((frame) => frame.duration);

export function CaretVisual() {
  const { step, ref, paused, setPaused, running } = useStepLoop(durations, POSTER);
  const frame = frames[step] ?? frames[POSTER]!;

  return (
    <Stage stageRef={ref} paused={paused} onPausedChange={setPaused} running={running}>
      <figure
        className="m-0 flex h-64 flex-col px-3 pt-12 pb-4 sm:px-8"
        style={{ opacity: frame.hidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
      >
        {/* A still, not a field: hidden from screen readers (the caption says it), and inert. */}
        <div aria-hidden="true" className="pointer-events-none relative select-none">
          <div
            className={cn(
              "flex h-11 items-center rounded-lg border bg-fd-background px-3 text-sm whitespace-pre transition-[border-color,box-shadow] duration-200 sm:text-base",
              frame.done
                ? "border-fd-primary"
                : "border-fd-ring/60 shadow-[0_0_0_3px] shadow-fd-ring/15",
            )}
          >
            {/* Not clipped while the caret has its label, which sits above the input. */}
            <span className={cn("min-w-0", frame.done && "truncate")}>
              {frame.text[0]}
              {!frame.done && <Caret gap={frame.gap} />}
              {frame.text[1]}
            </span>
            {frame.done && (
              <Check
                className="ms-auto size-4 shrink-0 text-fd-primary motion-safe:animate-pin-drop"
                strokeWidth={2.5}
              />
            )}
          </div>

          {frame.done && (
            <pre className="landing-fade-in absolute inset-x-0 top-full mt-2 mb-0 w-fit rounded-lg border border-dashed px-3 py-2 font-mono text-xs leading-5 whitespace-pre-wrap text-fd-muted-foreground">
              <span className="text-fd-foreground">onSelect(selection.details)</span>
              {"\n"}floor: &quot;1&quot;, door: &quot;th&quot;
              {"\n"}postal.code: &quot;1620&quot;
            </pre>
          )}

          <ul
            className="landing-popup-html absolute inset-x-0 top-full m-0 mt-2 list-none rounded-lg border bg-fd-popover p-1 shadow-lg"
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
                  "flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-xs sm:text-sm",
                  index === frame.list?.highlighted && "bg-fd-accent text-fd-accent-foreground",
                )}
              >
                <span className="truncate">{row.label}</span>
                <span className="shrink-0 text-[0.6875rem] text-fd-muted-foreground sm:text-xs">
                  {row.type}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <figcaption className="sr-only">
          Vesterbrog skrives, og vejen Vesterbrogade i 1620 København V vælges. Markøren står dér,
          hvor husnummeret skal stå. Der skrives 28, og nummeret vælges. Markøren flytter videre til
          etage og dør, og 1. th vælges.
        </figcaption>
      </figure>
    </Stage>
  );
}

/** The caret, in the primary colour, with a label over it for the part it's waiting for. */
function Caret({ gap }: { gap?: string }) {
  return (
    <span className="relative -mx-px inline-block h-[1.15em] w-0.5 translate-y-[0.2em] rounded-full bg-fd-primary">
      {gap && (
        // Keyed, so the label pops in again each time the caret lands in a new gap.
        <span
          key={gap}
          className="landing-chip absolute bottom-full left-1/2 mb-2.5 rounded-md bg-fd-primary px-2 py-1 text-xs leading-none font-medium whitespace-nowrap text-fd-primary-foreground"
        >
          {gap}
          <span className="absolute top-full left-1/2 -mt-1 size-2 -translate-x-1/2 rotate-45 bg-fd-primary" />
        </span>
      )}
    </span>
  );
}
