import { FEED_URL, parseFeed } from "../src/lib/feed";
import { CALENDAR_URL, USER_URL, parseCalendar, parseUser } from "../src/lib/github";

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
        // Cache good answers for 6 hours and never cache an error (GitHub rate-limits shared IPs).
        const cf = { cacheTtlByStatus: { "200-299": 21600, "300-599": 0 }, cacheEverything: true };
        const [res, user] = await Promise.all([
          fetch(CALENDAR_URL, { headers: { "user-agent": "portfolio-27", "x-requested-with": "XMLHttpRequest" }, cf }),
          fetch(USER_URL, { headers: { "user-agent": "portfolio-27", accept: "application/vnd.github+json" }, cf })
            .then((r) => (r.ok ? r.json() : {}))
            .catch(() => ({})),
        ]);
        if (!res.ok) throw new Error(`calendar ${res.status}`);
        const activity = { ...parseCalendar(await res.text()), profile: parseUser(user as object) };
        return Response.json(activity, {
          headers: { "cache-control": "public, max-age=3600" },
        });
      } catch {
        return Response.json(null, { status: 502 });
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
