import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { ExternalLink, Landmark } from "lucide-react";
import type { ReactNode } from "react";
import { siAntdesign, siShadcnui } from "simple-icons";
import { cn } from "@/lib/cn";
import type { ReferenceIconName } from "@/lib/reference-icons";

/** A brand's mark from simple-icons, in the text colour. */
export function BrandIcon({ path, className }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={path} />
    </svg>
  );
}

const icons: Record<ReferenceIconName, ReactNode> = {
  antd: <BrandIcon path={siAntdesign.path} />,
  shadcn: <BrandIcon path={siShadcnui.path} />,
  // KDS has no published mark; a government building stands in for the agency.
  kds: <Landmark aria-hidden="true" />,
};

export function ReferenceIcon({ icon }: { icon?: ReferenceIconName }) {
  return icon ? icons[icon] : <ExternalLink aria-hidden="true" />;
}

export interface ReferenceItem {
  title: string;
  href: string;
  icon?: ReferenceIconName;
}

/** Links to external documentation, styled like the page's "Copy Markdown" button. */
export function ReferenceButtons({ references }: { references: readonly ReferenceItem[] }) {
  return references.map((reference) => (
    <a
      key={reference.href}
      href={reference.href}
      target="_blank"
      rel="noreferrer noopener"
      className={buttonVariants({
        variant: "secondary",
        size: "sm",
        className: "gap-2 [&_svg]:size-3.5 [&_svg]:text-fd-muted-foreground",
      })}
    >
      <ReferenceIcon icon={reference.icon} />
      {reference.title}
    </a>
  ));
}

/** An inline link to external documentation with the brand's icon, for prose. */
export function Reference({
  href,
  icon,
  children,
}: {
  href: string;
  icon?: ReferenceIconName;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn("inline-flex items-center gap-1 [&_svg]:size-[0.9em] [&_svg]:shrink-0")}
    >
      <ReferenceIcon icon={icon} />
      {children}
    </a>
  );
}
