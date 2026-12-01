import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { ReactNode } from "react";
import { AddressInputDemo } from "./address-input-demo";
import { DesignSystemDemo } from "./design-system/form-demo";
import { FieldsDemo } from "./fields-demo";
import { QuickstartDemo } from "./quickstart-demo";

const demos = {
  "address-input": AddressInputDemo,
  "design-system": DesignSystemDemo,
  fields: FieldsDemo,
  quickstart: QuickstartDemo,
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
    <Tabs items={["Forhåndsvisning", "Kode"]}>
      <Tab value="Forhåndsvisning">
        <Demo />
      </Tab>
      <Tab value="Kode">{children}</Tab>
    </Tabs>
  );
}
