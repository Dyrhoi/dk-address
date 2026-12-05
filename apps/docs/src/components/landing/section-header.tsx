import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A landing section: a line across the whole page above it, and its content in the page's column. */
export function Section({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <section aria-labelledby={labelledBy} className="border-t">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">{children}</div>
    </section>
  );
}

/**
 * A landing section's header, split in two on wide screens: the eyebrow and title on the left,
 * the intro and its links on the right, centred on the title.
 */
export function SectionHeader({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  /** The intro: a paragraph, and links in a SectionLinks under it. */
  children: ReactNode;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
      <div>
        <p className="text-sm font-medium text-fd-primary">{eyebrow}</p>
        <h2
          id={id}
          className="mt-2 text-3xl leading-[1.1] font-semibold tracking-[-0.03em] text-balance sm:text-4xl lg:text-[2.75rem]"
        >
          {title}
        </h2>
      </div>
      {/* Centred on the title alone: the margin is the eyebrow's height, so the eyebrow doesn't
          count. An intro taller than the title starts level with it instead of above it. */}
      <div className="max-w-lg text-pretty text-fd-foreground/80 sm:text-lg lg:mt-7 lg:self-center [&_code]:font-mono [&_code]:text-[0.9em]">
        {children}
      </div>
    </div>
  );
}

export function SectionLinks({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">{children}</div>;
}

/** A quiet link with an arrow, for a section header or a feature. */
export function SectionLink({
  className,
  children,
  ...link
}: LinkProps & { className?: string; children: ReactNode }) {
  return (
    <Link
      {...link}
      className={cn(
        "inline-flex w-fit items-center gap-1 text-sm text-fd-muted-foreground transition-colors duration-150 hover:text-fd-foreground",
        className,
      )}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-3.5" />
    </Link>
  );
}
