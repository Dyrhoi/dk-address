import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { BlogFeatured, BlogList } from "@/components/blog";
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
  const [featured, ...rest] = Route.useLoaderData();
  return (
    <HomeLayout {...baseOptions()} links={danishLinks}>
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-16 px-4 py-12 md:py-20">
        <h1 className="sr-only">{title}</h1>
        {featured && <BlogFeatured post={featured} />}
        {rest.length > 0 && (
          <>
            <div className="border-t" />
            <section aria-labelledby="more-posts">
              <h2 id="more-posts" className="sr-only">
                Flere indlæg
              </h2>
              <BlogList posts={rest} />
            </section>
          </>
        )}
      </main>
    </HomeLayout>
  );
}
