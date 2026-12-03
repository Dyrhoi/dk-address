import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { ReactNode } from "react";
import { useLocale } from "@/lib/use-locale";
import { AddressIdDemo } from "./address-input/address-id-demo";
import { DemoField } from "./address-input/demo-field";
import { KindDemo } from "./address-input/kind-demo";
import { StateDemo } from "./address-input/state-demo";
import { DesignSystemDemo } from "./design-system/form-demo";
import { FieldsDemo } from "./fields-demo";
import { QuickstartDemo } from "./quickstart-demo";
import { StepsDemo } from "./steps-demo";
import { mount as mountWebComponent } from "./web-component/field";
import { mount as mountWebComponentForm } from "./web-component/form";
import { WebComponentDemo } from "./web-component/web-component-demo";

const demos = {
  "address-input": () => <DemoField />,
  kind: KindDemo,
  state: StateDemo,
  "address-id": AddressIdDemo,
  steps: StepsDemo,
  "design-system": DesignSystemDemo,
  fields: FieldsDemo,
  quickstart: QuickstartDemo,
  "web-component": () => <WebComponentDemo mount={mountWebComponent} />,
  "web-component-form": () => <WebComponentDemo mount={mountWebComponentForm} />,
};

const tabs = { en: ["Preview", "Code"], da: ["Forhåndsvisning", "Kode"] } as const;

/**
 * A live story next to its source. Pass the source as children, e.g. an `<include>` of the demo
 * file, so it is highlighted at build time. Without children there's no code tab.
 */
export function DemoPreview({
  name,
  caption,
  children,
}: {
  name: keyof typeof demos;
  /** What to try in the demo and what to look for, shown under it. */
  caption?: string;
  children?: ReactNode;
}) {
  const [preview, code] = tabs[useLocale()];
  const Demo = demos[name];
  const content = (
    <>
      <Demo />
      <PreviewCaption>{caption}</PreviewCaption>
    </>
  );
  if (!children) return <div className="my-6 rounded-xl border bg-fd-card p-4">{content}</div>;
  return (
    <Tabs items={[preview, code]}>
      <Tab value={preview}>{content}</Tab>
      <Tab value={code}>{children}</Tab>
    </Tabs>
  );
}

/** The line under a demo saying what to try and what happens. */
export function PreviewCaption({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="mt-4 mb-0 border-t pt-3 text-sm text-fd-muted-foreground">{children}</p>;
}
