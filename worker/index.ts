import { FEED_URL, parseFeed } from "../src/lib/feed";

interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/articles") {
      try {
        const res = await fetch(FEED_URL, { cf: { cacheTtl: 900, cacheEverything: true } });
        if (!res.ok) throw new Error(`feed ${res.status}`);
        return Response.json(parseFeed(await res.text()), {
          headers: { "cache-control": "public, max-age=900" },
        });
      } catch {
        return Response.json([], { status: 502 });
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
