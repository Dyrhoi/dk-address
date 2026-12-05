import { Pause, Play } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";

/**
 * Set by a grid that plays its illustrations one at a time, so a page full of them doesn't
 * move all at once. An illustration in a slot only runs on its turn. One that starts partway
 * through plays on to its last frame, then once more from its first, and says it's done there;
 * when its turn ends, done or cut off, it goes back to its still, while the grid dims it.
 */
export interface LoopSlot {
  playing: boolean;
  paused: boolean;
  onLoopEnd: () => void;
}

export const LoopSlotContext = createContext<LoopSlot | null>(null);

function subscribePageVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

function usePageVisible() {
  return useSyncExternalStore(
    subscribePageVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
}

/**
 * Steps through a looping illustration, one frame at a time, while it's on screen. Each frame
 * is a snapshot the component renders, and CSS transitions move between them, so the server
 * renders `start` as a still and a paused loop holds whatever frame it's on.
 *
 * It only advances while at least a third of it is visible, the tab is in front and nobody
 * pressed pause, and in a LoopSlot only on its turn. Under reduced motion it still advances,
 * and the CSS drops the movement, so the frames cut instead of slide.
 */
export function useStepLoop(durations: readonly number[], start = 0) {
  const slot = use(LoopSlotContext);
  const [step, setStep] = useState(start);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const pageVisible = usePageVisible();

  // Whether this turn has played from the first frame yet, so its loop can end on the last one.
  const [fromFirst, setFromFirst] = useState(start === 0);

  // A turn that ends goes back to the still, at the moment the grid dims the cell.
  const turn = slot ? slot.playing && !slot.paused : true;
  const [hadTurn, setHadTurn] = useState(turn);
  if (turn !== hadTurn) {
    setHadTurn(turn);
    if (slot && !slot.playing) {
      setStep(start);
      setFromFirst(start === 0);
    }
  }
  const loopEnded = useEffectEvent(() => slot?.onLoopEnd());

  const ref = useCallback((element: Element | null) => {
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const running = inView && pageVisible && !paused && turn;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const next = (step + 1) % durations.length;
      setStep(next);
      if (next === 0) {
        // Past the last frame. Having played from the first, that's a whole loop; if the grid
        // moves on, its turn ends and the step goes back to the still in the same render.
        if (fromFirst) loopEnded();
        setFromFirst(true);
      }
    }, durations[step]);
    return () => clearTimeout(timer);
  }, [running, step, durations, fromFirst]);

  return { step, setStep, ref, paused, setPaused, running };
}

/** Pauses an illustration that loops on its own, as WCAG asks of anything moving for over 5s. */
export function LoopToggle({
  paused,
  onPausedChange,
  className,
}: {
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={paused ? "Afspil animationen" : "Sæt animationen på pause"}
      onClick={() => onPausedChange(!paused)}
      className={cn(
        "grid size-7 place-items-center rounded-md border bg-fd-background/80 text-fd-muted-foreground backdrop-blur-sm transition-[color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring active:scale-[0.97]",
        className,
      )}
    >
      {paused ? (
        <Play aria-hidden="true" className="size-3.5" />
      ) : (
        <Pause aria-hidden="true" className="size-3.5" />
      )}
    </button>
  );
}

/**
 * A frame for an illustration, with the pause button in its corner. `running` comes from
 * useStepLoop: while it's off, what blinks or spins on its own holds still too (landing.css).
 */
export function Stage({
  children,
  paused,
  onPausedChange,
  running,
  className,
  stageRef,
}: {
  children: React.ReactNode;
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  running: boolean;
  className?: string;
  stageRef?: (element: Element | null) => void;
}) {
  return (
    <div
      ref={stageRef}
      data-running={running ? "" : undefined}
      className={cn(
        "landing-loop relative overflow-hidden rounded-2xl border bg-fd-card",
        className,
      )}
    >
      {children}
      <LoopToggle
        paused={paused}
        onPausedChange={onPausedChange}
        className="absolute right-3 bottom-3"
      />
    </div>
  );
}
