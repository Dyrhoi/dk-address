import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { usePathname } from "fumadocs-core/framework";
import { useFumadocsLoader } from "fumadocs-core/source/client";
// The spacious layout puts the page in a raised card next to a flat sidebar.
import { DocsLayout } from "fumadocs-ui/layouts/spacious";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
} from "fumadocs-ui/layouts/spacious/page";
import {
  TOC,
  TOCDropdown,
  TOCPopover,
  TOCProvider,
  type TOCProviderProps,
} from "fumadocs-ui/layouts/spacious/page/slots/toc";
import { Suspense, use } from "react";
import { useMDXComponents } from "@/components/mdx";
import { ReferenceButtons } from "@/components/references";
import { baseOptions } from "@/lib/layout.shared";
import { pageHead, pageTitle } from "@/lib/shared";
import { docs, source } from "@/lib/source";

/** Pages that moved, by their old path under `/docs`, so old links keep working. */
const moved: Record<string, string> = {
  "guides/address-input": "/docs/address-input",
  "reference/address-input": "/docs/address-input#api-reference",
  "guides/dawa": "/blog/skift-fra-dawa",
  "kds-component": "/blog/kds-adressevaelger-react",
};

export const Route = createFileRoute("/docs/$")({
  component: Page,
  beforeLoad: ({ params }) => {
    const to = moved[params._splat ?? ""];
    if (to) throw redirect({ href: to, statusCode: 301 });
  },
  loader: async ({ params }) => {
    const slugs = params._splat?.split("/") ?? [];
    const data = await serverLoader({ data: slugs });
    await docs.getPage(data.path)?.preload();
    return data;
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          title: pageTitle(loaderData.title),
          description: loaderData.description,
          path: loaderData.url,
        })
      : {},
});

const serverLoader = createServerFn({
  method: "GET",
})
  .validator((slugs: string[]) => slugs)
  .handler(async ({ data: slugs }) => {
    const page = source.getPage(slugs);
    if (!page) throw notFound();

    return {
      path: page.path,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      markdownUrl: `${page.url}.md`,
      pageTree: await source.serializePageTree(source.getPageTree()),
    };
  });

// DocsPage remounts its page panel when the pathname changes, but not the table of contents'
// provider around it, which then keeps watching the replaced headings. After a client-side
// navigation the pathname updates a render after the page, so remount the provider with the panel.
function PathnameTOCProvider(props: TOCProviderProps) {
  const pathname = usePathname();
  return <TOCProvider key={pathname} {...props} />;
}

const tocSlots = {
  provider: PathnameTOCProvider,
  main: TOC,
  popover: TOCPopover,
  dropdown: TOCDropdown,
};

function Content({ path, markdownUrl }: { path: string; markdownUrl: string }) {
  const page = docs.getPage(path);
  if (!page) throw new Error(`unknown page: ${path}`);

  const { toc } = use(page.load());
  const MDX = page.body;

  return (
    <DocsPage toc={toc} slots={{ toc: tocSlots }}>
      <DocsTitle>{page.title}</DocsTitle>
      <DocsDescription>{page.description}</DocsDescription>
      <div className="flex flex-row flex-wrap gap-2 items-center border-b -mt-4 pb-6">
        <ReferenceButtons references={page.references ?? []} />
        <MarkdownCopyButton markdownUrl={markdownUrl} />
      </div>
      <DocsBody>
        <MDX components={useMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

function Page() {
  const { path, pageTree, markdownUrl } = useFumadocsLoader(Route.useLoaderData());

  return (
    <DocsLayout {...baseOptions()} tree={pageTree}>
      <Suspense>
        <Content path={path} markdownUrl={markdownUrl} />
      </Suspense>
    </DocsLayout>
  );
}
