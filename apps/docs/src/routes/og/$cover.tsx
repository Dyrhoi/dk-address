import { createFileRoute, notFound } from "@tanstack/react-router";
import { blogCovers } from "@/components/blog/covers";
import { blogCoverNames, type BlogCoverName } from "@/lib/blog";

/*
 * A blog cover as a social card, 1200 by 630, for `bun run covers` to screenshot into
 * public/og/<cover>.png. Only in development: the live site serves the PNGs.
 */
export const Route = createFileRoute("/og/$cover")({
  beforeLoad: ({ params }) => {
    if (!import.meta.env.DEV || !blogCoverNames.includes(params.cover as BlogCoverName)) {
      throw notFound();
    }
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: CoverCard,
});

function CoverCard() {
  const { cover } = Route.useParams();
  const Drawing = blogCovers[cover as BlogCoverName];
  return (
    <div id="cover" className="relative h-[630px] w-[1200px] overflow-hidden bg-fd-card">
      <Drawing />
    </div>
  );
}
