import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { MARK, MARK_VIEW_BOX, type LogoVariant } from "./mark";

/** Muted while running locally, so a dev tab never passes for the live site. */
export const logoVariant: LogoVariant = import.meta.env.DEV ? "muted" : "brand";

/**
 * The dk-address mark without its tile, in the primary colour: Jutland and Zealand. Size it with
 * a size class; it's square.
 */
export function Logo({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox={MARK_VIEW_BOX}
      aria-hidden="true"
      className={cn(
        logoVariant === "brand" ? "text-fd-primary" : "text-fd-muted-foreground",
        className,
      )}
      {...props}
    >
      {MARK.map(({ x1, y1, x2, y2, r }, index) =>
        x1 === x2 && y1 === y2 ? (
          <circle key={index} cx={x1} cy={y1} r={r} fill="currentColor" />
        ) : (
          <path
            key={index}
            d={`M${x1} ${y1}L${x2} ${y2}`}
            stroke="currentColor"
            strokeWidth={2 * r}
            strokeLinecap="round"
          />
        ),
      )}
    </svg>
  );
}
