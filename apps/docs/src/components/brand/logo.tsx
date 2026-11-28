import { useId, type ComponentProps } from "react";
import { denmarkLogo } from "./denmark-logo-path";

/**
 * The dk-address mark: Denmark without Bornholm, filled with the brand gradient. Size it
 * with a height class; the width follows the outline. `public/favicon.svg` is the same shape.
 */
export function Logo({ className, ...props }: ComponentProps<"svg">) {
  const gradientId = useId();
  const { width, height, path } = denmarkLogo;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={className}
      style={{ aspectRatio: `${width} / ${height}` }}
      {...props}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2={width}
          y2={height}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" style={{ stopColor: "var(--color-brand-from)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-brand-to)" }} />
        </linearGradient>
      </defs>
      <path fill={`url(#${gradientId})`} d={path} />
    </svg>
  );
}
