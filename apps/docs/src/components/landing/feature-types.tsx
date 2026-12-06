import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { Stage, useStepLoop } from "./use-loop";

/*
 * TypeScript narrowing a pick: each `status` says which fields are set, so code that reads
 * `details` never checks for null, and the field's `kind` says what `details` is.
 */

type Kind = "address" | "accessAddress";

const detailsType: Record<Kind, string> = { address: "Address", accessAddress: "AccessAddress" };

/** The cases, top to bottom, and the type TypeScript gives each. */
const cases: { status: string; hint: (kind: Kind) => string; set?: boolean }[] = [
  { status: "loading", hint: () => "details: null" },
  { status: "success", hint: (kind) => `details: ${detailsType[kind]}`, set: true },
  { status: "error", hint: () => "error: AddressClientError" },
];

interface Frame {
  duration: number;
  /** The case TypeScript is in, or `null` before it starts. */
  at: number | null;
  /** How many cases show their type, from the top. */
  shown: number;
  kind: Kind;
  hidden?: boolean;
}

const frames: Frame[] = [
  { duration: 900, at: null, shown: 0, kind: "address" },
  { duration: 1100, at: 0, shown: 1, kind: "address" },
  { duration: 1700, at: 1, shown: 2, kind: "address" },
  { duration: 1300, at: 2, shown: 3, kind: "address" },
  { duration: 1400, at: 1, shown: 3, kind: "address" },
  // Another kind: only `details` changes.
  { duration: 2400, at: 1, shown: 3, kind: "accessAddress" },
  { duration: 450, at: 1, shown: 3, kind: "accessAddress", hidden: true },
];

/** Every case typed, on the one with the address: what the feature says, as a still. */
const POSTER = 4;
const durations = frames.map((frame) => frame.duration);

export function TypesVisual() {
  const { step, ref, paused, setPaused, running } = useStepLoop(durations, POSTER);
  const frame = frames[step] ?? frames[POSTER]!;
  const changed = frame.kind !== "address";

  return (
    <Stage stageRef={ref} paused={paused} onPausedChange={setPaused} running={running}>
      <figure
        className="pointer-events-none m-0 px-3 pt-6 pb-12 select-none sm:px-8"
        style={{ opacity: frame.hidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
      >
        <div
          aria-hidden="true"
          className="rounded-lg border bg-fd-background font-mono text-[0.6875rem] leading-6 whitespace-pre sm:text-xs"
        >
          {/* The field's kind, which types what a pick finishes on. */}
          <div className="flex h-10 items-center border-b px-3">
            <span className="truncate">
              <Muted>&lt;</Muted>AddressInput <Muted>kind=</Muted>
              {/* Edited in place, as in an editor: the new value fades in. */}
              <span
                key={frame.kind}
                className={cn("text-fd-primary", changed && "landing-fade-in")}
              >
                &quot;{frame.kind}&quot;
              </span>
              <Muted> /&gt;</Muted>
            </span>
          </div>

          <div className="py-2">
            <div className="ps-3">
              <Muted>switch</Muted> (selection?.status) <Muted>{"{"}</Muted>
            </div>
            <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
              {/* The case TypeScript is in, like an editor's current line. */}
              <div
                className="absolute inset-x-0 top-0 h-6 border-s-2 border-fd-primary bg-fd-accent"
                style={{
                  transform: `translateY(${(frame.at ?? 0) * 100}%)`,
                  opacity: frame.at === null ? 0 : 1,
                  transition: "transform 350ms var(--ease-strong-in-out), opacity 200ms ease-out",
                }}
              />
              {cases.map((item, index) => (
                <Case key={item.status} item={item} index={index} frame={frame} />
              ))}
            </div>
            <div className="ps-3">
              <Muted>{"}"}</Muted>
            </div>
          </div>
        </div>
      </figure>
      <figcaption className="sr-only">
        Kode, der tjekker selection.status. I hvert tilfælde viser TypeScript, hvad der er sat:
        details er null under loading og en Address ved success, og ved error er error en
        AddressClientError. Skiftes kind til accessAddress, bliver details en AccessAddress.
      </figcaption>
    </Stage>
  );
}

function Case({
  item,
  index,
  frame,
}: {
  item: (typeof cases)[number];
  index: number;
  frame: Frame;
}) {
  const shown = index < frame.shown;
  const hint = item.hint(frame.kind);
  return (
    <>
      {/* Above the highlight, which is positioned. */}
      <span className="relative ps-7">
        <Muted>case</Muted>{" "}
        <span
          className={cn(
            "transition-colors duration-200",
            frame.at === index ? "text-fd-primary" : "text-fd-foreground",
          )}
        >
          &quot;{item.status}&quot;
        </span>
        <Muted>:</Muted>
      </span>
      {/* The type TypeScript gives the case, as an inlay hint. */}
      <span className="relative flex min-w-0 items-center pe-3">
        <span
          className={cn(
            "flex min-w-0 origin-left items-center gap-1 rounded px-1.5 leading-5",
            item.set ? "bg-fd-primary/10 text-fd-primary" : "bg-fd-muted text-fd-muted-foreground",
          )}
          style={{
            opacity: shown ? 1 : 0,
            transform: shown ? "none" : "scale(0.96)",
            transition: "opacity 200ms ease-out, transform 200ms var(--ease-strong-out)",
          }}
        >
          {item.set && <Check className="size-3 shrink-0" strokeWidth={2.5} />}
          <span
            key={hint}
            className={cn("truncate", item.set && frame.kind !== "address" && "landing-fade-in")}
          >
            {hint}
          </span>
        </span>
      </span>
    </>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-fd-muted-foreground">{children}</span>;
}
