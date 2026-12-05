import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Stage, useStepLoop } from "./use-loop";

/** The KDS endpoints the field calls, top to bottom in the illustration. */
const endpoints = {
  search: { path: "/adresser/soeg", idle: "Fonetisk søgning" },
  houseNumbers: { path: "/navngivenvejpostnumre/{id}/husnumre", idle: "Alle vejens husnumre" },
  address: { path: "/adresser/{id}", idle: "Hele adressen" },
} as const;

type Endpoint = keyof typeof endpoints;

/** Where everything sits in one drawing of the diagram. */
interface Layout {
  viewBox: string;
  className: string;
  /** Where the line from the field comes down into dk-address. */
  inX: number;
  router: { x: number; y: number; width: number; height: number };
  pill: { x: number; width: number };
  endpointY: Record<Endpoint, number>;
  /** From dk-address out to an endpoint. */
  route: (y: number) => string;
}

const wideRouter = { x: 24, y: 70, width: 104, height: 48 };
const compactRouter = { x: 4, y: 14, width: 96, height: 30 };

const layouts: Layout[] = [
  // The router left, the endpoints fanned out to its right.
  {
    viewBox: "0 0 480 190",
    className: "hidden sm:block",
    inX: 76,
    router: wideRouter,
    pill: { x: 184, width: 280 },
    endpointY: { search: 30, houseNumbers: 94, address: 158 },
    route: (y) => {
      const mid = wideRouter.y + wideRouter.height / 2;
      return `M${wideRouter.x + wideRouter.width} ${mid} C156 ${mid} 156 ${y} 184 ${y}`;
    },
  },
  // On phones the router sits on top and a trunk feeds the endpoints, so the pills get the
  // whole width and their paths stay readable.
  {
    viewBox: "0 0 320 222",
    className: "sm:hidden",
    inX: 52,
    router: compactRouter,
    pill: { x: 40, width: 276 },
    endpointY: { search: 84, houseNumbers: 140, address: 196 },
    route: (y) => `M22 ${compactRouter.y + compactRouter.height} V${y - 10} Q22 ${y} 32 ${y} H40`,
  },
];

interface Frame {
  duration: number;
  /** The text before and after the caret. */
  text: [string, string];
  done?: boolean;
  /** The endpoint this frame calls; `local` matches in the browser without a request. */
  route?: Endpoint;
  local?: boolean;
  /** What each endpoint answered, if it was called in this frame. */
  results: Partial<Record<Endpoint, { text: string; empty?: boolean }>>;
  hidden?: boolean;
}

const POSTCODE = ", 1620 København V";

const frames: Frame[] = [
  {
    duration: 1900,
    text: ["Vesterbrog", ""],
    route: "search",
    results: { search: { text: "Vesterbrogade, Vesterbro Torv …" } },
  },
  {
    duration: 1900,
    text: ["Vesterbrogade ", POSTCODE],
    route: "houseNumbers",
    results: { houseNumbers: { text: "Henter vejens husnumre én gang" } },
  },
  // What KDS' search does with a house number that isn't whole.
  {
    duration: 1700,
    text: ["Vesterbrogade 2", POSTCODE],
    route: "search",
    results: { search: { text: "0 forslag: kun hele husnumre", empty: true } },
  },
  // The swap: dk-address matches the numbers it already has.
  {
    duration: 2100,
    text: ["Vesterbrogade 2", POSTCODE],
    route: "houseNumbers",
    local: true,
    results: {
      search: { text: "0 forslag: kun hele husnumre", empty: true },
      houseNumbers: { text: "2 → 2A, 20, 28 … i browseren" },
    },
  },
  {
    duration: 1900,
    text: ["Vesterbrogade 28, ", POSTCODE],
    route: "search",
    results: { search: { text: "st., 1. tv, 1. th …" } },
  },
  {
    duration: 2400,
    text: ["Vesterbrogade 28, 3. th", POSTCODE],
    done: true,
    route: "address",
    results: { address: { text: "onSelect(selection.details)" } },
  },
];
frames.push({ ...frames[frames.length - 1]!, duration: 450, hidden: true });

/** The swap is what the row is about, so the server renders it. */
const POSTER = 3;
const durations = frames.map((frame) => frame.duration);

export function RoutingVisual() {
  const { step, ref, paused, setPaused, running } = useStepLoop(durations, POSTER);
  const frame = frames[step] ?? frames[POSTER]!;

  return (
    <Stage stageRef={ref} paused={paused} onPausedChange={setPaused} running={running}>
      <figure
        className="pointer-events-none m-0 flex flex-col px-4 pt-6 pb-12 select-none sm:px-8 sm:pb-4"
        style={{ opacity: frame.hidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
      >
        {/* The field, with the caret where the next part goes. */}
        <div
          aria-hidden="true"
          className={cn(
            "flex h-11 items-center rounded-lg border bg-fd-background px-3 text-sm whitespace-pre transition-[border-color] duration-200",
            frame.done && "border-fd-primary",
          )}
        >
          <span className="truncate">
            {frame.text[0]}
            {!frame.done && (
              <span className="landing-caret relative -mx-px inline-block h-[1.1em] w-0.5 translate-y-[0.2em] bg-fd-foreground" />
            )}
            <span>{frame.text[1]}</span>
          </span>
          {frame.done && (
            <Check
              className="ms-auto size-4 shrink-0 text-fd-primary motion-safe:animate-pin-drop"
              strokeWidth={2.5}
            />
          )}
        </div>

        {layouts.map((layout) => (
          <Diagram key={layout.viewBox} layout={layout} frame={frame} step={step} />
        ))}
        <figcaption className="sr-only">
          Mens adressen skrives, kalder dk-address det opslag i KDS, der passer til trinnet:
          søgningen for vejnavnet, vejens husnumre, når vejen er valgt, og den hele adresse til
          sidst. KDS&apos; søgning finder 0 forslag for husnummer 2, men feltet matcher 2 med vejens
          husnumre og finder 2A, 20 og 28.
        </figcaption>
      </figure>
    </Stage>
  );
}

/** dk-address and the endpoints, with the frame's request drawn on. */
function Diagram({ layout, frame, step }: { layout: Layout; frame: Frame; step: number }) {
  const { router, inX } = layout;
  return (
    <svg
      viewBox={layout.viewBox}
      aria-hidden="true"
      className={cn("mt-[-1px] h-auto w-full overflow-visible", layout.className)}
    >
      {/* The field hands every keystroke and pick to dk-address. */}
      <path d={`M${inX} 0V${router.y}`} className="stroke-fd-border" strokeWidth="1.5" />
      {frame.route && !frame.local && (
        <path
          key={`in-${step}`}
          d={`M${inX} 0V${router.y}`}
          pathLength={1}
          strokeWidth="2"
          className="landing-route landing-draw stroke-fd-primary"
          style={{ animationDuration: "220ms" }}
        />
      )}

      <rect
        x={router.x}
        y={router.y}
        width={router.width}
        height={router.height}
        rx="12"
        className="fill-fd-background stroke-fd-border"
      />
      <text
        x={router.x + router.width / 2}
        y={router.y + router.height / 2 + 4}
        textAnchor="middle"
        fontSize="12"
        className="fill-fd-foreground font-mono"
      >
        dk-address
      </text>

      {(Object.keys(endpoints) as Endpoint[]).map((endpoint) => {
        const active = frame.route === endpoint;
        const result = frame.results[endpoint];
        const y = layout.endpointY[endpoint];
        const d = layout.route(y);
        return (
          <g key={endpoint}>
            <path d={d} fill="none" className="stroke-fd-border" strokeWidth="1.5" />
            {/* A request draws its line out to the endpoint. A local match is dashed: no request. */}
            {active &&
              (frame.local ? (
                <path
                  key={`local-${step}`}
                  d={d}
                  fill="none"
                  strokeWidth="2"
                  strokeDasharray="3 4"
                  className="landing-fade-in stroke-fd-primary"
                />
              ) : (
                <path
                  key={`out-${step}`}
                  d={d}
                  fill="none"
                  pathLength={1}
                  strokeWidth="2"
                  className="landing-route landing-draw stroke-fd-primary"
                  style={{ animationDelay: "200ms" }}
                />
              ))}
            <Pill
              x={layout.pill.x}
              width={layout.pill.width}
              y={y}
              path={endpoints[endpoint].path}
              detail={result?.text ?? endpoints[endpoint].idle}
              state={result ? (result.empty ? "empty" : active ? "active" : "idle") : "idle"}
              // The pill lights up when the line reaches it, not when the request leaves.
              delay={active && !frame.local ? 480 : 120}
            />
          </g>
        );
      })}
    </svg>
  );
}

function Pill({
  x,
  width,
  y,
  path,
  detail,
  state,
  delay,
}: {
  x: number;
  width: number;
  y: number;
  path: string;
  detail: string;
  state: "idle" | "active" | "empty";
  delay: number;
}) {
  const top = y - 22;
  return (
    <g>
      <rect
        x={x}
        y={top}
        width={width}
        height="44"
        rx="10"
        className="fill-fd-background stroke-fd-border"
      />
      <rect
        x={x + 0.75}
        y={top + 0.75}
        width={width - 1.5}
        height="42.5"
        rx="9.25"
        strokeWidth="1.5"
        className="fill-fd-accent stroke-fd-primary"
        style={{
          opacity: state === "active" ? 1 : 0,
          transition: `opacity 200ms ease-out ${state === "active" ? delay : 0}ms`,
        }}
      />
      <text
        x={x + 14}
        y={top + 18}
        fontSize="11"
        className={cn(
          "font-mono",
          state === "active" ? "fill-fd-accent-foreground" : "fill-fd-foreground",
        )}
      >
        {path}
      </text>
      <g
        key={detail}
        className="landing-fade-in"
        style={{ animationDelay: `${state === "idle" ? 0 : delay}ms` }}
      >
        {state === "empty" && (
          <X
            x={x + 12}
            y={top + 25}
            width="11"
            height="11"
            className="text-fd-muted-foreground"
            strokeWidth={2.5}
          />
        )}
        <text
          x={x + (state === "empty" ? 27 : 14)}
          y={top + 34}
          fontSize="11"
          className={state === "active" ? "fill-fd-accent-foreground" : "fill-fd-muted-foreground"}
        >
          {detail}
        </text>
      </g>
    </g>
  );
}
