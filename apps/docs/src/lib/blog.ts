import { createGetUrl } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";

export const blogPageSchema = pageSchema.extend({
  /** Publish date. Posts are sorted by it, and the newest is featured on `/blog`. */
  date: z.iso.date().or(z.date()).optional(),
  /** Date of the last substantial change. The post shows it, but `date` still decides the order. */
  updated: z.iso.date().or(z.date()).optional(),
  /** Minutes it takes to read, shown next to the date. An estimate, written by hand. */
  readingTime: z.number().int().positive().optional(),
  /** Keys in `blogAuthors`. */
  authors: z.array(z.string()).optional(),
  /** Cover image URL. Without one, the featured post shows the map of Denmark. */
  image: z.string().optional(),
});

export interface BlogAuthor {
  name: string;
  /** Role, shown under the name on the post. */
  title?: string;
  /** Profile link. */
  url?: string;
  /** Avatar URL. */
  image?: string;
}

export interface BlogPost {
  url: string;
  title: string;
  description?: string;
  date?: Date;
  /** Set when the post was changed after `date`. */
  updated?: Date;
  readingTime?: number;
  /** Cover image URL. */
  image?: string;
  authors: BlogAuthor[];
}

interface BlogPage {
  url: string;
  data: z.output<typeof blogPageSchema>;
}

/** A GitHub user as an author, with their GitHub avatar. */
function githubAuthor(login: string, title?: string): BlogAuthor {
  return {
    name: login,
    title,
    url: `https://github.com/${login}`,
    image: `https://github.com/${login}.png?size=96`,
  };
}

/** The authors a post's `authors` frontmatter can name. */
export const blogAuthors: Record<string, BlogAuthor> = {
  dyrhoi: githubAuthor("Dyrhoi", "Vedligeholder"),
};

/** URL of a blog route, like `getBlogUrl(["skift-fra-dawa"])`. */
export const getBlogUrl = createGetUrl("/blog");

/** The posts, newest first, undated posts on top. Unknown author keys show as names. */
export function getPosts(pages: BlogPage[], authors: Record<string, BlogAuthor> = {}): BlogPost[] {
  const posts = pages.map(({ url, data }): BlogPost => ({
    url,
    title: data.title,
    description: data.description,
    date: data.date === undefined ? undefined : new Date(data.date),
    updated: data.updated === undefined ? undefined : new Date(data.updated),
    readingTime: data.readingTime,
    image: data.image,
    authors: (data.authors ?? []).map((id) => authors[id] ?? { name: id }),
  }));

  const now = Date.now();
  return posts.sort((a, b) => (b.date?.getTime() ?? now) - (a.date?.getTime() ?? now));
}

/** The post at `url`, and the posts published right after (`newer`) and before (`older`) it. */
export function findPost(
  posts: BlogPost[],
  url: string,
): { post: BlogPost; newer?: BlogPost; older?: BlogPost } | undefined {
  const index = posts.findIndex((post) => post.url === url);
  const post = posts[index];
  if (!post) return;

  return { post, newer: posts[index - 1], older: posts[index + 1] };
}
