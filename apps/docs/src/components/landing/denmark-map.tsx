import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { denmarkMap, type MapArea } from "./denmark-map-data";

/** A point in ETRS89 / UTM zone 32N metres, as KDS returns it. */
export interface MapPoint {
  key: string;
  x: number;
  y: number;
}

type Xy = [x: number, y: number];

/** One marker: every suggestion within a few kilometres of the first one there. */
interface Place {
  /** From the first suggestion's position, so it stays put while the list changes around it. */
  key: string;
  x: number;
  y: number;
  suggestionKeys: string[];
}

const { width, height, mainland, bornholm } = denmarkMap;
/** Room around the land so markers at the coast aren't cut off. */
const PAD = 12;
/** Points closer than this (km) count as one place. */
const SAME_PLACE_KM = 4;
/** Delay between markers fading in, in milliseconds. */
const STAGGER_MS = 30;
/** How long a marker takes to fade out. Matches `.landing-marker-out`. */
const EXIT_MS = 150;

function project(point: { x: number; y: number }): Xy {
  const area: MapArea = point.x >= bornholm.minE ? bornholm : mainland;
  return [point.x / 1000 - area.originE, area.originN - point.y / 1000];
}

function groupPlaces(points: readonly MapPoint[]): Place[] {
  const places: Place[] = [];
  for (const point of points) {
    const place = places.find((candidate) => near(candidate, point));
    if (place) place.suggestionKeys.push(point.key);
    else
      places.push({
        key: `${Math.round(point.x / 100)}:${Math.round(point.y / 100)}`,
        x: point.x,
        y: point.y,
        suggestionKeys: [point.key],
      });
  }
  return places;
}

/** The points with the ones in the same place merged, in their original order. */
export function distinctPlaces(points: readonly MapPoint[]): { x: number; y: number }[] {
  return groupPlaces(points);
}

export interface DenmarkMapProps {
  /** Suggestions with a known position. Ones in the same place share a marker. */
  points: readonly MapPoint[];
  /** Key of the highlighted suggestion; its place's marker grows. */
  highlighted?: string | null;
  /** The picked address. */
  pin?: MapPoint | null;
  className?: string;
}

function near(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < SAME_PLACE_KM * 1000;
}

const signatureOf = (places: readonly Place[]) => places.map((place) => place.key).join("|");

/**
 * Keeps markers steady while the list changes: a place near one already shown takes over
 * its key and position, so it neither moves nor pops again. Places that are gone stay for
 * one exit animation as `leaving`, so they collapse instead of vanishing.
 */
function useStablePlaces(next: Place[]): { places: Place[]; leaving: Place[] } {
  const [shown, setShown] = useState<Place[]>([]);
  const [leaving, setLeaving] = useState<Place[]>([]);

  const taken = new Set<string>();
  const places = next.map((place) => {
    const match = shown.find((old) => !taken.has(old.key) && near(old, place));
    if (!match) return place;
    taken.add(match.key);
    return { ...place, key: match.key, x: match.x, y: match.y };
  });

  // `next` is a new array on every render, so compare keys, not arrays.
  if (signatureOf(places) !== signatureOf(shown)) {
    const present = new Set(places.map((place) => place.key));
    const gone = shown.filter((place) => !present.has(place.key));
    setLeaving((current) => [
      ...current.filter(
        (place) => !present.has(place.key) && !gone.some((other) => other.key === place.key),
      ),
      ...gone,
    ]);
    setShown(places);
  }

  useEffect(() => {
    if (leaving.length === 0) return;
    const timer = setTimeout(() => setLeaving([]), EXIT_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return { places, leaving };
}

/**
 * Denmark in the UTM 32N grid KDS uses, with Bornholm in an inset. Hidden from assistive
 * technology: name the element around it, which says what the map shows.
 */
export function DenmarkMap({ points, highlighted, pin, className }: DenmarkMapProps) {
  const { places, leaving } = useStablePlaces(groupPlaces(points));

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${height + PAD * 2}`}
      aria-hidden="true"
      className={cn("landing-map overflow-visible", className)}
    >
      <g className="fill-fd-secondary stroke-fd-muted-foreground/50" strokeLinejoin="round">
        <path d={mainland.path} vectorEffect="non-scaling-stroke" />
        <rect
          {...bornholm.inset}
          rx="6"
          className="fill-transparent stroke-fd-muted-foreground/30"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
        <path d={bornholm.path} vectorEffect="non-scaling-stroke" />
      </g>

      {leaving.map((place) => (
        <Marker key={place.key} place={place} delay={0} active={false} leaving />
      ))}
      {places.map((place, index) => (
        <Marker
          key={place.key}
          place={place}
          delay={index * STAGGER_MS}
          active={highlighted != null && place.suggestionKeys.includes(highlighted)}
        />
      ))}

      {pin && <Pin key={placeKey(pin)} point={pin} />}
    </svg>
  );
}

function placeKey(point: { x: number; y: number }): string {
  return `${Math.round(point.x / 100)}:${Math.round(point.y / 100)}`;
}

/** A small dot in the primary colour, in a hairline ring. The highlighted one opens its ring. */
function Marker({
  place,
  delay,
  active,
  leaving = false,
}: {
  place: Place;
  delay: number;
  active: boolean;
  leaving?: boolean;
}) {
  const [x, y] = project(place);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        data-anim=""
        className={leaving ? "landing-marker-out" : "landing-marker-in"}
        style={{ "--delay": `${delay}ms` } as CSSProperties}
      >
        <circle
          r={active ? 11 : 7}
          className={cn(
            "stroke-fd-primary transition-[r,fill-opacity,stroke-opacity] duration-200 ease-out",
            active ? "fill-fd-primary/15" : "fill-fd-primary/8 stroke-fd-primary/45",
          )}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          r={active ? 4 : 3.2}
          className="fill-fd-primary transition-[r] duration-200 ease-out"
        />
      </g>
    </g>
  );
}

/** The picked address: the marker's language, a size up, with a centre. */
function Pin({ point }: { point: MapPoint }) {
  const [x, y] = project(point);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g data-anim="" className="motion-safe:animate-pin-drop">
        <circle
          r="12"
          className="fill-fd-primary/12 stroke-fd-primary/60"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <circle r="5" className="fill-fd-primary" />
        <circle r="1.8" className="fill-fd-background" />
      </g>
    </g>
  );
}
