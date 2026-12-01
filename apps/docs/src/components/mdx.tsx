import { Step, Steps } from "fumadocs-ui/components/steps";
import { TypeTable } from "fumadocs-ui/components/type-table";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { BlockPreview } from "./blocks/block-preview";
import { DemoPreview } from "./demos/demo-preview";
import { Reference, ReferenceIcon } from "./references";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    BlockPreview,
    DemoPreview,
    Reference,
    ReferenceIcon,
    Step,
    Steps,
    TypeTable,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
