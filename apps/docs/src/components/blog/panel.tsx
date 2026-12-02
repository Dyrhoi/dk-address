"use client";
import { type TOCItemInfo, type TOCItemType, useTOCSelector } from "fumadocs-core/toc";
import { ChevronDown, ShareIcon, TextIcon } from "lucide-react";
import { type ComponentProps, type CSSProperties, useState } from "react";
import { TOCScrollArea, useTOCItems } from "../toc";
import { TOCItem, TOCItems } from "../toc/default";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";
import { cn } from "../../lib/cn";

const buttonClass =
  "inline-flex items-center gap-2 rounded-lg px-3 py-2 font-medium transition-all duration-150 hover:bg-fd-accent hover:text-fd-accent-foreground active:scale-95";

/** The table of contents and share button of a post, in a column next to it. */
export function BlogSidebar({ className }: { className?: string }) {
  const items = useTOCItems();

  return (
    <aside
      aria-label="På denne side"
      className={cn(
        // Sticks below the 56px header, level with the top of the post.
        "sticky top-14 flex max-h-[calc(100dvh-3.5rem)] flex-col self-start ps-6 pe-4 pt-12 pb-6 text-sm",
        className,
      )}
    >
      {items.length > 0 && (
        <>
          <p className="inline-flex items-center gap-1.5 text-fd-muted-foreground">
            <TextIcon className="size-4" />
            På denne side
          </p>
          <TOCScrollArea>
            <TOCItems>
              {items.map((item) => (
                <TOCItem key={item.url} item={item} />
              ))}
            </TOCItems>
          </TOCScrollArea>
        </>
      )}
      <ShareButton className="-ms-3 self-start" />
    </aside>
  );
}

/** The table of contents and share button of a post, floating at the bottom. */
export function BlogPanel({ className }: { className?: string }) {
  const items = useTOCItems();
  const [open, setOpen] = useState(false);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn(
        "fixed bottom-2 left-1/2 z-20 w-full max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-xl border bg-fd-secondary/80 p-1 text-sm shadow-md backdrop-blur-sm sm:bottom-4 sm:max-w-[400px]",
        className,
      )}
    >
      <CollapsibleContent>
        <TOCScrollArea className="max-h-[min(600px,calc(100vh-7.5rem))]">
          <TOCItems>
            {items.map((item) => (
              <TOCItem key={item.url} item={item} onClick={() => setOpen(false)} />
            ))}
          </TOCItems>
        </TOCScrollArea>
      </CollapsibleContent>
      <div className="flex flex-row gap-2">
        {items.length > 0 && (
          // Fills the row, so the chevron and the share button stay put as the heading changes.
          <CollapsibleTrigger className={cn(buttonClass, "min-w-0 flex-1 text-start")}>
            <TOCProgress
              className={cn(
                "shrink-0 text-fd-muted-foreground transition-colors",
                open && "text-fd-primary",
              )}
            />
            <ActiveHeading fallback="Indhold" className="flex-1" />
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 text-fd-muted-foreground transition-transform",
                open && "rotate-180",
              )}
            />
          </CollapsibleTrigger>
        )}
        <ShareButton className="ms-auto shrink-0" />
      </div>
    </Collapsible>
  );
}

/** Opens the share sheet, or copies the link where there is none. */
function ShareButton({ className }: { className?: string }) {
  const [shared, onShare] = useCopyButton(() =>
    navigator.share
      ? navigator.share({ title: document.title, url: location.href })
      : navigator.clipboard.writeText(location.href),
  );

  return (
    <button
      type="button"
      className={cn(buttonClass, "text-fd-muted-foreground", className)}
      onClick={onShare}
    >
      <ShareIcon className="size-3.5 shrink-0" />
      {shared ? "Kopieret" : "Del"}
    </button>
  );
}

// The same as the docs' table of contents bar (fumadocs-ui's spacious layout), which doesn't export them.
const selectTopmost = (items: TOCItemInfo[]) => items.find((item) => item.active)?.original;
const selectProgress = (items: TOCItemInfo[]) =>
  (items.findLastIndex((item) => item.active) + 1) / Math.max(1, items.length);

/** The heading the reader is at, rolling in from the direction they scroll. */
function ActiveHeading({ fallback, className }: { fallback: string; className?: string }) {
  const items = useTOCItems();
  const active = useTOCSelector(selectTopmost);
  const [shown, setShown] = useState({ item: active, roll: 1 });
  if (shown.item !== active) {
    const index = (item?: TOCItemType) => (item ? items.indexOf(item) : -1);
    setShown({ item: active, roll: index(active) >= index(shown.item) ? 1 : -1 });
  }

  return (
    <span className={cn("flex min-w-0 overflow-hidden", className)}>
      <span
        key={active?.url}
        className="truncate motion-safe:animate-fd-roll-in"
        style={{ "--fd-roll": shown.roll } as CSSProperties}
      >
        {active ? active.title : fallback}
      </span>
    </span>
  );
}

/**
 * A ring that fills up to the last heading on screen. Hidden from screen readers, so the button's
 * name is just the heading.
 */
function TOCProgress({ size = 16, ...props }: ComponentProps<"svg"> & { size?: number }) {
  const value = useTOCSelector(selectProgress);
  const circle = { cx: size / 2, cy: size / 2, r: size / 2 - 1.5, fill: "none", strokeWidth: 1.5 };
  const circumference = 2 * Math.PI * circle.r;

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} width={size} height={size} {...props}>
      <circle {...circle} className="stroke-current/25" />
      <circle
        {...circle}
        stroke="currentColor"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - value)}
        transform={`rotate(-90 ${circle.cx} ${circle.cy})`}
        className="transition-[stroke-dashoffset] duration-300"
      />
    </svg>
  );
}
