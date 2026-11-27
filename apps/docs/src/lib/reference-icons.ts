/** Icons a `references` frontmatter entry or `<Reference>` can use. Anything else shows an external-link icon. */
export const referenceIconNames = ["antd", "shadcn", "kds"] as const;

export type ReferenceIconName = (typeof referenceIconNames)[number];
