import { useEffect, useRef } from "react";

/** Mounts a plain DOM demo, like ui-sdk's web component demos, so its code is what readers copy. */
export function WebComponentDemo({ mount }: { mount: (root: HTMLElement) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    mount(root);
    return () => root.replaceChildren();
  }, [mount]);
  return <div ref={ref} className="not-prose web-component-demo" />;
}
