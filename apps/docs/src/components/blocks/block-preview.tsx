import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Blocks live in their own workspace packages (`blocks/*`) with their own dependencies.
 * The docs never import them: in dev the iframe points at the block's dev server, and the
 * build copies the block's static demo into `public/blocks/<name>/`.
 */
const blocks = {
  antd: { devUrl: "http://localhost:3101/", path: "/blocks/antd/" },
};

export type BlockName = keyof typeof blocks;

export function BlockPreview({
  name,
  minHeight = 480,
  children,
}: {
  name: BlockName;
  minHeight?: number;
  children?: ReactNode;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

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
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown; height?: unknown } | null;
      if (data?.type === "kds-block-height" && typeof data.height === "number") {
        setHeight(Math.max(minHeight, Math.ceil(data.height)));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [minHeight]);

  const base = import.meta.env.DEV ? blocks[name].devUrl : blocks[name].path;

  return (
    <Tabs items={["Preview", "Code"]}>
      <Tab value="Preview">
        {theme && (
          <iframe
            ref={iframeRef}
            title={`${name} block demo`}
            src={`${base}?theme=${theme}`}
            style={{ width: "100%", height, border: 0 }}
          />
        )}
      </Tab>
      <Tab value="Code">{children}</Tab>
    </Tabs>
  );
}
