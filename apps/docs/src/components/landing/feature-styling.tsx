import { cn } from "@/lib/cn";
import { Stage, useStepLoop } from "./use-loop";

/** Looks the open field cycles through. The colours live in landing.css, per `data-look`. */
const looks = [
  { id: "shadcn", label: "shadcn/ui" },
  { id: "antd", label: "Ant Design" },
  { id: "mui", label: "MUI" },
  { id: "custom", label: "Din egen CSS" },
] as const;

const durations = looks.map(() => 2600);

const suggestions = [
  { label: "Vesterbrogade 28, st., 1620 København V" },
  { label: "Vesterbrogade 28, 1. tv, 1620 København V" },
  { label: "Vesterbrogade 28, 1. th, 1620 København V" },
];

export function StylingVisual() {
  const { step, setStep, ref, paused, setPaused, running } = useStepLoop(durations);
  const look = looks[step] ?? looks[0];

  return (
    <Stage stageRef={ref} paused={paused} onPausedChange={setPaused} running={running}>
      <div className="flex flex-col gap-5 px-4 pt-6 pb-4 sm:px-8">
        {/* Picking a look stops the cycle on it. */}
        <fieldset className="flex min-w-0 flex-wrap gap-1.5 pe-9">
          <legend className="sr-only">Vis feltet med</legend>
          {looks.map((option, index) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={index === step}
              onClick={() => {
                setStep(index);
                setPaused(true);
              }}
              className="h-7 rounded-full border px-3 text-xs text-fd-muted-foreground transition-[color,background-color,border-color] duration-150 hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring aria-pressed:border-fd-primary/40 aria-pressed:bg-fd-accent aria-pressed:text-fd-accent-foreground"
            >
              {option.label}
            </button>
          ))}
        </fieldset>

        {/* A still of an open field: what it looks like, not something to type in. */}
        <figure
          aria-hidden="true"
          data-look={look.id}
          className="landing-look pointer-events-none m-0 h-56 select-none"
        >
          <p className="landing-look-label">Adresse</p>
          <div className="landing-look-input">
            <span className="truncate">
              Vesterbrogade 28,{" "}
              <span className="landing-caret -mx-px inline-block h-[1.1em] w-px translate-y-[0.2em] bg-current" />
              , 1620 København V
            </span>
          </div>
          <ul className="landing-look-popup">
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.label}
                className={cn("landing-look-item", index === 1 && "landing-look-highlighted")}
              >
                <span className="truncate">{suggestion.label}</span>
                <span className="landing-look-type">Adresse</span>
              </li>
            ))}
          </ul>
        </figure>
      </div>
    </Stage>
  );
}
