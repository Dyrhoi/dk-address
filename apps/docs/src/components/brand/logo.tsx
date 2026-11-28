import type { ComponentProps } from "react";
import { cssColor, logoRects, TILE, type LogoVariant } from "./pixel-logo";

/** Muted while running locally, so a dev tab never passes for the live site. */
export const logoVariant: LogoVariant = import.meta.env.DEV ? "muted" : "brand";

/** The dk-address mark, Denmark in pixels. Size it with a size class; it's square. */
export function Logo({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg viewBox={`0 0 ${TILE} ${TILE}`} aria-hidden="true" className={className} {...props}>
      {logoRects(logoVariant).map((rect, index) => (
        <rect
          key={index}
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          rx={rect.radius}
          fill={cssColor(rect.fill)}
        />
      ))}
    </svg>
  );
}
