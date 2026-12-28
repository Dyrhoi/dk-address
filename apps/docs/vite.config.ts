import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import {
  createFileSystemGeneratorCache,
  createGenerator,
  remarkAutoTypeTable,
} from "fumadocs-typescript";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

// Reference pages generate their type tables from the packages' source with
// `<auto-type-table path="…" name="…" />`, so the descriptions are the packages' JSDoc.
const generator = createGenerator({
  tsconfigPath: "./tsconfig.json",
  cache: createFileSystemGeneratorCache(".cache/fumadocs-typescript"),
});

// The short type in a table's row calls every union "union" and every interface "object",
// `boolean` and optional props included. Show booleans, named types like `SearchKind`, and short
// unions of literals like `"address" | "accessAddress"` as they are.
const typeSimplifier = {
  override({ type, checker }: Parameters<NonNullable<TypeSimplifier["override"]>>[0]) {
    const text = checker.typeToString(type).replace(/ \| undefined$/, "");
    if (/^(boolean|true|false)$/.test(text)) return "boolean";
    if (text.length > 48) return undefined;
    if (/^([A-Z][\w.]*(<.+>)?|string|number)( \| null)?$/.test(text)) return text;
    if (/^("[^"]*"|\d+)( \| ("[^"]*"|\d+))+$/.test(text)) return text;
    return undefined;
  },
};
type TypeSimplifier = NonNullable<
  NonNullable<Parameters<typeof remarkAutoTypeTable>[0]>["options"]
>["typeSimplifier"] & {};

export default defineConfig({
  server: {
    port: Number(process.env.PORT) || 3000,
  },
  plugins: [
    fumadocsMdx({
      globalOptions: {
        mdxOptions: {
          remarkPlugins: [[remarkAutoTypeTable, { generator, options: { typeSimplifier } }]],
          // The landing page reads a code block's lines as elements (`linesOf`), not as HTML.
          rehypeCodeOptions: { tokens: "jsx" },
        },
      },
    }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
      },
    }),
    react(),
    nitro(),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      tslib: "tslib/tslib.es6.js",
    },
  },
});
