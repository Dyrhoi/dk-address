import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PreviewCaption } from "../demos/demo-preview";

/**
 * Blocks live in their own workspace packages (`blocks/*`) with their own dependencies.
 * The docs never import them: in dev the iframe points at the block's dev server, and the
 * build copies the block's static demo into `public/blocks/<name>/`.
 *
 * A demo posts `{ type: "kds-block-height", height }` from an effect, so the first message
 * also means it has rendered with its styles. The iframe stays hidden until then.
 */
const blocks = {
  antd: { devUrl: "http://localhost:3101/", path: "/blocks/antd/" },
  shadcn: { devUrl: "http://localhost:3102/", path: "/blocks/shadcn/" },
  html: { devUrl: "http://localhost:3103/", path: "/blocks/html/" },
};

export type BlockName = keyof typeof blocks;

/** Show the demo anyway this long after `load`, in case it never reports. */
const READY_FALLBACK_MS = 2000;

export function BlockPreview({
  name,
  demo,
  minHeight = 480,
  caption,
  children,
}: {
  name: BlockName;
  /** Another demo in the same block, passed as `?demo=`. */
  demo?: string;
  minHeight?: number;
  /** What to try in the demo and what to look for, shown under it. */
  caption?: string;
  children?: ReactNode;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  // The src that has finished rendering. A theme change loads a new src, which hides the demo again.
  const [readySrc, setReadySrc] = useState<string | null>(null);
  const fallbackTimer = useRef<number | undefined>(undefined);

  // Rendered client-side only, and reloaded when the docs theme changes.
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data as { type?: unknown; height?: unknown } | null;
      if (data?.type === "kds-block-height" && typeof data.height === "number") {
        setHeight(Math.max(minHeight, Math.ceil(data.height)));
        setReadySrc(iframe.getAttribute("src"));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [minHeight]);

  useEffect(() => () => window.clearTimeout(fallbackTimer.current), []);

  const base = import.meta.env.DEV ? blocks[name].devUrl : blocks[name].path;
  const src = theme ? `${base}?${demo ? `demo=${demo}&` : ""}theme=${theme}` : null;
  const ready = src !== null && readySrc === src;

  return (
    <Tabs items={["Preview", "Code"]}>
      <Tab value="Preview">
        <div className="relative" style={{ height }}>
          {!ready && (
            <output className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-fd-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Loading demo…
            </output>
          )}
          {src && (
            <iframe
              ref={iframeRef}
              title={demo ? `Demo of the ${name} block with fields` : `Demo of the ${name} block`}
              src={src}
              onLoad={(event) => {
                const loaded = event.currentTarget.getAttribute("src");
                window.clearTimeout(fallbackTimer.current);
                fallbackTimer.current = window.setTimeout(
                  () => setReadySrc(loaded),
                  READY_FALLBACK_MS,
                );
              }}
              className="transition-opacity duration-200"
              style={{ width: "100%", height, border: 0, opacity: ready ? 1 : 0 }}
            />
          )}
        </div>
        <PreviewCaption>{caption}</PreviewCaption>
      </Tab>
      <Tab value="Code">{children}</Tab>
    </Tabs>
  );
}
