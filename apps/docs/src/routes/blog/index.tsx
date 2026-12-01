import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { BlogCards } from "@/components/blog";
import { blogAuthors, getPosts } from "@/lib/blog";
import { baseOptions, danishLinks } from "@/lib/layout.shared";
import { pageHead, pageTitle } from "@/lib/shared";
import { blogSource } from "@/lib/source";

const title = "Blog";
const description =
  "Om at skifte fra DAWA til KDS Adressevælger og om at bygge danske adressefelter i React.";

export const Route = createFileRoute("/blog/")({
  component: Page,
  loader: () => loadPosts(),
  head: () => pageHead({ title: pageTitle(title), description, path: "/blog" }),
});

const loadPosts = createServerFn({ method: "GET" }).handler(() =>
  getPosts(blogSource.getPages(), blogAuthors),
);

function Page() {
  const posts = Route.useLoaderData();
  return (
    <HomeLayout {...baseOptions()} links={danishLinks}>
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-4 py-12">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="text-fd-muted-foreground">{description}</p>
        </div>
        <BlogCards posts={posts} />
      </main>
    </HomeLayout>
  );
}
