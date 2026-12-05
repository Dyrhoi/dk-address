import { type BlogAuthor, type BlogPost, blogAuthors } from "./blog";
import { appDescription, appName, githubUrl, isoDate, siteHref } from "./shared";

/*
 * schema.org data, as JSON-LD in the page head, for search engines and AI tools: what the site
 * and its code are, and what each post is. Pass it to `pageHead` as `structuredData`.
 */

const website = siteHref("/#website");
const blog = siteHref("/blog#blog");

function person(author: BlogAuthor) {
  return { "@type": "Person", name: author.name, url: author.url };
}

/** The home page's: the site, and the code it's about. */
export function siteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": website,
        url: siteHref("/"),
        name: appName,
        description: appDescription,
        inLanguage: ["da", "en"],
      },
      {
        "@type": "SoftwareSourceCode",
        "@id": siteHref("/#code"),
        name: appName,
        description: appDescription,
        url: siteHref("/"),
        codeRepository: githubUrl,
        programmingLanguage: "TypeScript",
        runtimePlatform: "Web browser",
        license: "https://opensource.org/licenses/MIT",
        author: blogAuthors.dyrhoi && person(blogAuthors.dyrhoi),
        isPartOf: { "@id": website },
      },
    ],
  };
}

/** A post's, with `image`, the path of its social card. */
export function postStructuredData(post: BlogPost, image: string) {
  const url = siteHref(post.url);
  const modified = post.updated ?? post.date;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#post`,
    url,
    mainEntityOfPage: url,
    headline: post.title,
    description: post.description,
    image: siteHref(image),
    inLanguage: "da",
    datePublished: post.date && isoDate(post.date),
    dateModified: modified && isoDate(modified),
    author: post.authors.map(person),
    isPartOf: { "@type": "Blog", "@id": blog, name: `${appName} blog`, url: siteHref("/blog") },
  };
}
