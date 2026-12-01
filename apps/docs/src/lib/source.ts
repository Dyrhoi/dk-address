import { llms, loader } from "fumadocs-core/source";
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons";
import { pageSchema } from "fumadocs-core/source/schema";
import { defineCollections, defineDocs } from "fumadocs-mdx/macro";
import { z } from "zod";
import { blogPageSchema, getBlogUrl } from "./blog";
import { referenceIconNames } from "./reference-icons";
import { docsRoute } from "./shared";

/** External docs shown as buttons under the description, e.g. the component library's own page. */
const references = z
  .array(
    z.object({
      title: z.string(),
      href: z.url(),
      icon: z.enum(referenceIconNames).optional(),
    }),
  )
  .optional();

/** The English docs under `/docs`. */
export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    async: true,
    schema: pageSchema.extend({ references }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
});

export const source = loader({
  source: docs.toFumadocsSource(),
  baseUrl: docsRoute,
  plugins: [lucideIconsPlugin()],
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText("processed")}`,
});

/** The Danish posts under `/blog`, for people searching in Danish, e.g. for a way off DAWA. */
export const blog = defineCollections({
  type: "doc",
  dir: "content/blog",
  async: true,
  schema: blogPageSchema.extend({ references }),
});

export const blogSource = loader({
  source: blog.toFumadocsSource(),
  baseUrl: getBlogUrl([]),
});
