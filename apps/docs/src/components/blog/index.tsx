import { Image } from "fumadocs-core/framework";
import Link from "fumadocs-core/link";
import type { TOCItemType } from "fumadocs-core/toc";
import { ChevronLeftIcon, ChevronRightIcon, CornerLeftUpIcon } from "lucide-react";
import { type ComponentProps, Fragment, type ReactNode } from "react";
import { DenmarkMap } from "@/components/landing/denmark-map";
import type { BlogAuthor, BlogPost } from "@/lib/blog";
import { cn } from "@/lib/cn";
import { TOCProvider } from "../toc";
import { blogCovers } from "./covers";
import { BlogPanel, BlogSidebar } from "./panel";

const dateFormat = new Intl.DateTimeFormat("da-DK", { dateStyle: "medium", timeZone: "UTC" });

/** Vesterbrogade 28, 1620 København V, the address in every example, in UTM 32N. */
const coverPin = { key: "vesterbrogade-28", x: 723695, y: 6175405 };

/** The newest post, large, with its cover next to it. */
export function BlogFeatured({ post }: { post: BlogPost }) {
  return (
    <Link href={post.url} className="group grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <BlogCover post={post} className="transition-colors group-hover:border-fd-primary/40" />
      <div className="flex flex-col gap-4">
        <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl">
          {post.title}
        </h2>
        {post.description && (
          <p className="text-lg text-pretty text-fd-muted-foreground">{post.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-fd-muted-foreground">
          {post.authors.length > 0 && (
            <span className="inline-flex items-center gap-2">
              <AuthorAvatars authors={post.authors} decorative />
              {authorNames(post.authors)}
            </span>
          )}
          <BlogMeta post={post} />
        </div>
      </div>
    </Link>
  );
}

/** The other posts, one row each: title, authors and date. */
export function BlogList({ posts }: { posts: BlogPost[] }) {
  return (
    <ul className="flex flex-col">
      {posts.map((post) => (
        <li key={post.url}>
          <Link
            href={post.url}
            className="-mx-3 grid gap-x-8 gap-y-1 rounded-lg px-3 py-4 transition-colors hover:bg-fd-accent/60 md:grid-cols-[1fr_auto_7rem] md:items-center"
          >
            <h3 className="font-medium text-pretty">{post.title}</h3>
            <AuthorAvatars authors={post.authors} className="max-md:hidden" />
            {post.date && (
              <BlogDate
                date={post.date}
                className="text-sm text-fd-muted-foreground md:text-right"
              />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Whether the post has a cover of its own, an image or a drawing, rather than the map. */
export function hasOwnCover(post: BlogPost): boolean {
  return Boolean(post.image || post.cover);
}

/**
 * The post's cover: its image, the drawing its `cover` names, or else the map of Denmark with a
 * pin on Vesterbrogade 28.
 */
export function BlogCover({ post, className }: { post: BlogPost; className?: string }) {
  const Drawing = post.cover && blogCovers[post.cover];
  return (
    <div
      className={cn(
        "relative aspect-[16/10] overflow-hidden rounded-xl border bg-fd-card",
        className,
      )}
    >
      {post.image ? (
        <Image
          src={post.image}
          alt=""
          width={1200}
          height={750}
          className="size-full object-cover"
        />
      ) : Drawing ? (
        <Drawing />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(color-mix(in oklab, var(--color-fd-muted-foreground) 35%, transparent) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
              maskImage: "radial-gradient(ellipse at center, black 35%, transparent 85%)",
            }}
          />
          <DenmarkMap
            points={[]}
            pin={coverPin}
            className="absolute inset-0 m-auto h-[85%] w-auto"
          />
        </>
      )}
    </div>
  );
}

/**
 * "1. dec. 2026 · 6 min. læsetid". With `showUpdated`, for the post itself, also "Opdateret 2. dec.
 * 2026" when the post was changed after it was published.
 */
export function BlogMeta({
  post,
  showUpdated = false,
  className,
}: {
  post: BlogPost;
  showUpdated?: boolean;
  className?: string;
}) {
  const updated =
    showUpdated && post.updated && (!post.date || post.updated > post.date)
      ? post.updated
      : undefined;
  const parts: { key: string; node: ReactNode }[] = [];
  if (post.date) parts.push({ key: "date", node: <BlogDate date={post.date} /> });
  if (updated) {
    parts.push({
      key: "updated",
      node: (
        <span>
          Opdateret <BlogDate date={updated} />
        </span>
      ),
    });
  }
  if (post.readingTime) {
    parts.push({ key: "reading", node: <span>{post.readingTime} min. læsetid</span> });
  }
  if (parts.length === 0) return null;

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2", className)}>
      {parts.map(({ key, node }, index) => (
        <Fragment key={key}>
          {index > 0 && <span aria-hidden="true">·</span>}
          {node}
        </Fragment>
      ))}
    </span>
  );
}

/** Overlapping avatars. `decorative` when the names are shown next to them. */
function AuthorAvatars({
  authors,
  decorative = false,
  className,
}: {
  authors: BlogAuthor[];
  decorative?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex flex-row -space-x-2", className)}>
      {authors.map(
        (author) =>
          author.image && (
            <Image
              key={author.name}
              src={author.image}
              alt={decorative ? "" : author.name}
              title={author.name}
              width={28}
              height={28}
              className="size-7 rounded-full border-2 border-fd-background bg-fd-muted"
            />
          ),
      )}
    </span>
  );
}

/** "Dyrhoi", or "Dyrhoi, +2 andre". */
function authorNames(authors: BlogAuthor[]): string {
  const [first, ...rest] = authors;
  if (!first) return "";
  return rest.length > 0 ? `${first.name}, +${rest.length} andre` : first.name;
}

export interface BlogPageProps extends ComponentProps<"article"> {
  /**
   * Shows the table of contents: in a column on the right where the screen is wide enough to keep
   * the post centred next to it, and in a floating panel at the bottom where it isn't.
   */
  toc?: TOCItemType[];
}

export function BlogPage({ toc, className, ...props }: BlogPageProps) {
  const article = (
    <article
      {...props}
      className={cn(
        "mx-auto flex w-full max-w-[760px] flex-col gap-8 px-4 py-12",
        // Room for the floating panel.
        toc && "pb-24 xl:col-start-2 xl:pb-12",
        className,
      )}
    />
  );
  if (!toc) return article;

  // From xl, an empty column on the left as wide as the table of contents keeps the post centred.
  return (
    <TOCProvider toc={toc}>
      <div className="xl:grid xl:grid-cols-[1fr_minmax(0,760px)_1fr]">
        {article}
        <BlogSidebar className="max-xl:hidden" />
      </div>
      <BlogPanel className="xl:hidden" />
    </TOCProvider>
  );
}

export function BlogBackLink({
  children = "Tilbage til bloggen",
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cn(
        "inline-flex items-center gap-2 text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground",
        props.className,
      )}
    >
      <CornerLeftUpIcon className="size-3.5" />
      {children}
    </Link>
  );
}

export function BlogTitle({ children, className, ...props }: ComponentProps<"h1">) {
  return (
    <h1
      {...props}
      className={cn(
        "text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl",
        className,
      )}
    >
      {children}
    </h1>
  );
}

/** Each author with their avatar, name and role. */
export function BlogAuthors({
  authors,
  className,
  ...props
}: ComponentProps<"div"> & { authors: BlogAuthor[] }) {
  return (
    <div {...props} className={cn("flex flex-row flex-wrap gap-x-8 gap-y-3", className)}>
      {authors.map((author) => {
        const content = (
          <>
            {author.image && (
              <Image
                src={author.image}
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-full border bg-fd-muted"
              />
            )}
            <span className="flex flex-col leading-tight">
              <span className="font-medium">{author.name}</span>
              {author.title && (
                <span className="text-sm text-fd-muted-foreground">{author.title}</span>
              )}
            </span>
          </>
        );

        return author.url ? (
          <a
            key={author.name}
            href={author.url}
            className="inline-flex items-center gap-3 transition-colors hover:text-fd-primary"
          >
            {content}
          </a>
        ) : (
          <span key={author.name} className="inline-flex items-center gap-3">
            {content}
          </span>
        );
      })}
    </div>
  );
}

export function BlogDate({
  date,
  ...props
}: Omit<ComponentProps<"time">, "children"> & { date: Date | string }) {
  const value = new Date(date);

  return (
    <time dateTime={value.toISOString()} {...props}>
      {dateFormat.format(value)}
    </time>
  );
}

/** Adds typography styles. */
export function BlogBody(props: ComponentProps<"div">) {
  return <div {...props} className={cn("prose min-w-0", props.className)} />;
}

/** Links to the newer and older posts. */
export function BlogPostNav({
  newer,
  older,
  className,
  ...props
}: ComponentProps<"nav"> & { newer?: BlogPost; older?: BlogPost }) {
  if (!newer && !older) return;

  return (
    <nav {...props} className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {newer && (
        <PostLink post={newer}>
          <ChevronLeftIcon className="size-3.5 rtl:rotate-180" />
          Nyere indlæg
        </PostLink>
      )}
      {older && (
        <PostLink post={older} className="sm:col-start-2 sm:items-end">
          Ældre indlæg
          <ChevronRightIcon className="size-3.5 rtl:rotate-180" />
        </PostLink>
      )}
    </nav>
  );
}

function PostLink({
  post,
  className,
  children,
}: {
  post: BlogPost;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={post.url}
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-fd-card p-4 text-fd-card-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1 text-xs text-fd-muted-foreground">
        {children}
      </span>
      <span className="font-medium">{post.title}</span>
    </Link>
  );
}
