import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { Suspense, use } from "react";
import {
  BlogAuthors,
  BlogBackLink,
  BlogBody,
  BlogDate,
  BlogDescription,
  BlogHeader,
  BlogPage,
  BlogPostNav,
  BlogTitle,
} from "@/components/blog";
import { useMDXComponents } from "@/components/mdx";
import { ReferenceButtons } from "@/components/references";
import { blogAuthors, findPost, getPosts } from "@/lib/blog";
import { baseOptions, danishLinks } from "@/lib/layout.shared";
import { pageHead, pageTitle } from "@/lib/shared";
import { blog, blogSource } from "@/lib/source";

export const Route = createFileRoute("/blog/$slug")({
  component: Page,
  loader: async ({ params }) => {
    const data = await loadPost({ data: params.slug });
    await blog.get(data.path)?.preload();
    return data;
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          title: pageTitle(loaderData.post.title),
          description: loaderData.post.description,
          path: loaderData.post.url,
        })
      : {},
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
      <BlogHeader>
        <BlogBackLink href="/blog">Alle indlæg</BlogBackLink>
        <BlogTitle>{post.title}</BlogTitle>
        <BlogDescription>{post.description}</BlogDescription>
        <div className="flex flex-row flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <BlogAuthors authors={post.authors} />
          {post.date && <BlogDate date={post.date} className="text-fd-muted-foreground" />}
        </div>
        {references.length > 0 && (
          <div className="flex flex-row flex-wrap gap-2">
            <ReferenceButtons references={references} />
          </div>
        )}
      </BlogHeader>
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
