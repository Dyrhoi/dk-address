import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useMemo,
  useReducer,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";
import { CaretVisual } from "./feature-caret";
import { RoutingVisual } from "./feature-routing";
import { StylingVisual } from "./feature-styling";
import { TypesVisual } from "./feature-types";
import { Section, SectionHeader, SectionLink } from "./section-header";
import { type LoopSlot, LoopSlotContext, LoopToggle } from "./use-loop";

interface Feature {
  title: string;
  body: ReactNode;
  link: { label: string; page: string; hash?: string };
  Visual: ComponentType;
}

// Types before styling, so the two fields (caret and styling) sit on a diagonal in the grid.
const features: Feature[] = [
  {
    title: "Markøren venter, hvor næste del skal stå",
    body: (
      <>
        Vælger man en vej, står markøren dér, hvor husnummeret skal stå. Efter nummeret flytter den
        videre til etage og dør.
      </>
    ),
    link: { label: "Sådan virker feltet", page: "how-it-works" },
    Visual: CaretVisual,
  },
  {
    title: "Det rigtige opslag til hvert trin",
    body: (
      <>
        KDS&apos; søgning finder kun hele husnumre, så <code>2</code> finder ikke <code>28</code>.
        Feltet vælger selv opslaget og matcher husnumre på begyndelsen.
      </>
    ),
    link: { label: "Sådan søger KDS", page: "kds-api" },
    Visual: RoutingVisual,
  },
  {
    title: "Typer, du kan stole på",
    body: (
      <>
        Tjek <code>status</code>, og TypeScript ved, om <code>details</code> er sat.{" "}
        <code>kind</code> afgør, om det er en <code>Address</code> eller en{" "}
        <code>AccessAddress</code>. Svarene fra KDS tjekkes og bliver til vores egne typer, så din
        kode ikke afhænger af udbyderen.
      </>
    ),
    link: { label: "Typerne", page: "reference/core", hash: "selection" },
    Visual: TypesVisual,
  },
  {
    title: "Din styling eller dit komponentbibliotek",
    body: (
      <>Ustylede dele, der tager dine klasser, og færdige blokke til shadcn/ui og Ant Design.</>
    ),
    link: { label: "Style feltet", page: "guides/styling" },
    Visual: StylingVisual,
  },
];

/**
 * What dk-address adds on top of KDS, as a grid of four cells: a loop that shows it, and what it
 * does. On a wide screen the loops take turns, so the grid never moves all at once: one plays a
 * whole loop while the others hold their still, greyed out, and after one round they all rest.
 * Pointing at a cell, or tabbing into it, plays that one for as long as you stay.
 */
export function LandingFeatures() {
  const wide = useWide();
  const [paused, setPaused] = useState(false);
  const [{ current }, dispatch] = useReducer(turns, features.length, firstRound);

  const slots = useMemo(
    () =>
      features.map((_, index): LoopSlot => ({
        playing: current === index,
        paused,
        onLoopEnd: () => dispatch({ type: "end", index }),
      })),
    [current, paused],
  );

  return (
    <Section labelledBy="features">
      <SectionHeader
        id="features"
        eyebrow="Oven på KDS Adressevælger"
        title="Fra vejnavn til dør, ét trin ad gangen"
      >
        <p>
          KDS finder adresserne. Feltet hjælper folk fra første bogstav til den hele adresse, uden
          at du skal kende API&apos;ets særheder.
        </p>
      </SectionHeader>

      <div className="landing-bento relative mt-12 grid grid-cols-1 overflow-hidden rounded-2xl border lg:mt-16 lg:grid-cols-2">
        {features.map((feature, index) => (
          <Cell
            key={feature.title}
            feature={feature}
            index={index}
            slot={wide ? slots[index]! : null}
            // While a round is on, the one in colour is the one playing.
            dimmed={wide && current !== null && current !== index}
            dispatch={dispatch}
          />
        ))}
        {/* One pause for the grid, in place of each loop's own. */}
        <LoopToggle
          paused={paused}
          onPausedChange={setPaused}
          className="absolute right-3 bottom-3 hidden lg:grid"
        />
      </div>
    </Section>
  );
}

interface Turns {
  /** The cell that's playing, or null once the round is over. */
  current: number | null;
  /** The cells still to play a whole loop, in order. */
  queue: number[];
  done: number[];
  /** The cell under the pointer or holding focus: it keeps going round. */
  held: number | null;
}

type TurnAction =
  | { type: "end"; index: number }
  | { type: "enter"; index: number }
  | { type: "leave"; index: number };

function firstRound(count: number): Turns {
  return {
    current: 0,
    queue: Array.from({ length: count - 1 }, (_, index) => index + 1),
    done: [],
    held: null,
  };
}

function turns(state: Turns, action: TurnAction): Turns {
  switch (action.type) {
    case "end": {
      if (action.index !== state.current) return state;
      const done = state.done.includes(action.index) ? state.done : [...state.done, action.index];
      if (state.held === action.index) return { ...state, done };
      const [next = null, ...queue] = state.queue;
      return { ...state, current: next, queue, done };
    }
    case "enter": {
      if (state.current === action.index) {
        return state.held === action.index ? state : { ...state, held: action.index };
      }
      const queue = state.queue.filter((index) => index !== action.index);
      // Cut off before its loop ended, it gets its turn back next.
      if (state.current !== null && !state.done.includes(state.current)) {
        queue.unshift(state.current);
      }
      return { ...state, current: action.index, queue, held: action.index };
    }
    case "leave":
      return state.held === action.index ? { ...state, held: null } : state;
  }
}

const wideQuery = "(min-width: 1024px)";

function subscribeWide(listener: () => void) {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Two columns: below that the cells stack, and each loop plays on its own as you scroll. */
function useWide() {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(wideQuery).matches,
    () => false,
  );
}

function Cell({
  feature,
  index,
  slot,
  dimmed,
  dispatch,
}: {
  feature: Feature;
  index: number;
  slot: LoopSlot | null;
  dimmed: boolean;
  dispatch: (action: TurnAction) => void;
}) {
  // Watching where the pointer and focus are, not handling them: the cell itself isn't a control.
  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const enter = () => dispatch({ type: "enter", index });
      const leave = () => dispatch({ type: "leave", index });
      const pointerEnter = (event: PointerEvent) => {
        if (event.pointerType === "mouse") enter();
      };
      const focusOut = (event: FocusEvent) => {
        if (!element.contains(event.relatedTarget as Node | null)) leave();
      };
      element.addEventListener("pointerenter", pointerEnter);
      element.addEventListener("pointerleave", leave);
      element.addEventListener("focusin", enter);
      element.addEventListener("focusout", focusOut);
      return () => {
        element.removeEventListener("pointerenter", pointerEnter);
        element.removeEventListener("pointerleave", leave);
        element.removeEventListener("focusin", enter);
        element.removeEventListener("focusout", focusOut);
      };
    },
    [dispatch, index],
  );
  const { Visual } = feature;

  return (
    <article
      ref={ref}
      // Two rows of the grid, illustration and text, so the text in a row of cells starts at
      // the same height whatever the length of the text or the illustration beside it.
      className={cn(
        "flex flex-col lg:row-span-2 lg:grid lg:grid-rows-subgrid",
        index > 0 && "border-t",
        index === 1 && "lg:border-t-0",
        index % 2 === 1 && "lg:border-l",
      )}
    >
      <div
        className={cn(
          "landing-cell flex min-h-80 flex-1 items-center px-2 pt-6 transition-[filter,opacity] duration-500 ease-out sm:px-4 lg:pt-10",
          dimmed && "opacity-45 grayscale",
        )}
      >
        {/* Always a provider, so turning it on at lg doesn't remount the loop. */}
        <LoopSlotContext value={slot}>
          <div className="w-full">
            <Visual />
          </div>
        </LoopSlotContext>
      </div>
      <div className="px-6 pt-2 pb-8 sm:px-8 sm:pb-10">
        <h3 className="font-medium text-balance">{feature.title}</h3>
        <p className="mt-2 max-w-md text-sm text-pretty text-fd-muted-foreground [&_code]:font-mono [&_code]:text-fd-foreground">
          {feature.body}
        </p>
        <SectionLink
          to="/docs/$"
          params={{ _splat: feature.link.page }}
          hash={feature.link.hash}
          className="mt-4"
        >
          {feature.link.label}
        </SectionLink>
      </div>
    </article>
  );
}
