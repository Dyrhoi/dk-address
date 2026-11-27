import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { ReactNode } from "react";
import { ReactDemo } from "./react-demo";
import { UiSdkDemo } from "./ui-sdk-demo";

const demos = {
  react: ReactDemo,
  "ui-sdk": UiSdkDemo,
};

/**
 * A live story next to its source. Pass the source as children, e.g. an
 * `<include>` of the demo file, so it is highlighted at build time.
 */
export function DemoPreview({
  name,
  children,
}: {
  name: keyof typeof demos;
  children?: ReactNode;
}) {
  const Demo = demos[name];
  return (
    <Tabs items={["Preview", "Code"]}>
      <Tab value="Preview">
        <Demo />
      </Tab>
      <Tab value="Code">{children}</Tab>
    </Tabs>
  );
}
