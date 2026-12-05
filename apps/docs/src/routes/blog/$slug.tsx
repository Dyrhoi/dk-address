import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { Suspense, use } from "react";
import {
  BlogAuthors,
  BlogBackLink,
  BlogBody,
  BlogCover,
  BlogMeta,
  BlogPage,
  BlogPostNav,
  BlogTitle,
  hasOwnCover,
} from "@/components/blog";
import { useMDXComponents } from "@/components/mdx";
import { ReferenceButtons } from "@/components/references";
import { blogAuthors, findPost, getPosts } from "@/lib/blog";
import { baseOptions, danishLinks } from "@/lib/layout.shared";
import { defaultCard, pageHead, pageTitle } from "@/lib/shared";
import { blog, blogSource } from "@/lib/source";
import { postStructuredData } from "@/lib/structured-data";

/** Posts whose slug changed, by their old slug, so old links and search results keep working. */
const moved: Record<string, string> = {
  "kds-komponent": "/blog/kds-adressevaelger-react",
};

export const Route = createFileRoute("/blog/$slug")({
  component: Page,
  beforeLoad: ({ params }) => {
    const to = moved[params.slug];
    if (to) throw redirect({ href: to, statusCode: 301 });
  },
  loader: async ({ params }) => {
    const data = await loadPost({ data: params.slug });
    await blog.get(data.path)?.preload();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { post } = loaderData;
    // A drawn cover's card, from `bun run covers`.
    const image = post.cover ? `/og/${post.cover}.png` : defaultCard;
    return pageHead({
      title: pageTitle(post.title),
      description: post.description,
      path: post.url,
      image,
      article: { published: post.date, modified: post.updated, author: post.authors[0]?.url },
      structuredData: postStructuredData(post, image),
    });
  },
});

const loadPost = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(({ data: slug }) => {
    const page = blogSource.getPage([slug]);
    if (!page) throw notFound();
    const found = findPost(getPosts(blogSource.getPages(), blogAuthors), page.url);
    if (!found) throw notFound();
    return { path: page.path, references: page.data.references ?? [], ...found };
  });

function Content() {
  const { path, post, newer, older, references } = Route.useLoaderData();
  const entry = blog.get(path);
  if (!entry) throw new Error(`unknown post: ${path}`);

  const { toc } = use(entry.load());
  const MDX = entry.body;

  return (
    <BlogPage toc={toc}>
      <header className="flex flex-col items-start gap-5 border-b pb-8">
        <BlogBackLink href="/blog">Alle indlæg</BlogBackLink>
        <BlogTitle>{post.title}</BlogTitle>
        <BlogMeta post={post} showUpdated className="text-sm text-fd-muted-foreground" />
        <BlogAuthors authors={post.authors} />
        {references.length > 0 && (
          <div className="flex flex-row flex-wrap gap-2">
            <ReferenceButtons references={references} />
          </div>
        )}
      </header>
      {/* Only a cover of its own: the map says nothing about a particular post. */}
      {hasOwnCover(post) && <BlogCover post={post} />}
      <BlogBody>
        <MDX components={useMDXComponents()} />
      </BlogBody>
      <BlogPostNav newer={newer} older={older} />
    </BlogPage>
  );
}

function Page() {
  return (
    <HomeLayout {...baseOptions()} links={danishLinks}>
      <Suspense>
        <Content />
      </Suspense>
    </HomeLayout>
  );
}
