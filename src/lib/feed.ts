// Shared by the Worker (production) and the Vite dev server: turns the blog's
// RSS feed into JSON, with links moved onto the blog's real domain.
export const BLOG_ORIGIN = "https://blog.piyushtiwari.engineer";
export const FEED_URL = `${BLOG_ORIGIN}/rss.xml`;

export interface Article {
  title: string;
  url: string;
  date: string;
  description: string;
}

// Posts that exist in the blog but should not be listed (template leftovers).
const HIDDEN = ["/posts/your-blog-post-slug/"];

const decode = (s: string) =>
  s
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m?.[1] ? decode(m[1]) : "";
};

export function parseFeed(xml: string): Article[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items
    .map((item) => {
      let path = "/";
      try {
        path = new URL(tag(item, "link")).pathname;
      } catch {
        /* keep "/" */
      }
      return {
        title: tag(item, "title"),
        url: BLOG_ORIGIN + path,
        date: new Date(tag(item, "pubDate")).toISOString(),
        description: tag(item, "description"),
        path,
      };
    })
    .filter((a) => a.title && !HIDDEN.includes(a.path))
    .map(({ path: _path, ...a }) => a)
    .sort((a, b) => b.date.localeCompare(a.date));
}
