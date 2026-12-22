import { FEED_URL, parseFeed } from "../src/lib/feed";
import { CALENDAR_URL, parseCalendar } from "../src/lib/github";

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
    if (url.pathname === "/api/activity") {
      try {
        const res = await fetch(CALENDAR_URL, {
          headers: { "user-agent": "portfolio-27", "x-requested-with": "XMLHttpRequest" },
          cf: { cacheTtl: 21600, cacheEverything: true },
        });
        if (!res.ok) throw new Error(`calendar ${res.status}`);
        return Response.json(parseCalendar(await res.text()), {
          headers: { "cache-control": "public, max-age=3600" },
        });
      } catch {
        return Response.json(null, { status: 502 });
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
