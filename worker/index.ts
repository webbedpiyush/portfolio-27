import { FEED_URL, parseFeed } from "../src/lib/feed";
import { CALENDAR_URL, USER_URL, parseCalendar, parseUser } from "../src/lib/github";
import { freshFor, matchesUrl, parseMatches } from "../src/lib/madrid";

interface Env {
  ASSETS: Fetcher;
  FOOTBALL_DATA_KEY: string;
}

// Real Madrid's live, next and last match. Cached at the edge for as long as the answer stays fresh,
// so the free football-data.org plan (10 calls a minute) is never the limit. Freshness is tracked in
// our own header because the zone's cache settings rewrite cache-control on cached responses.
async function madrid(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  // Browsers keep an answer for 30 s at most, so a live score never goes stale on screen.
  const reply = (body: string, status = 200) =>
    new Response(body, {
      status,
      headers: { "content-type": "application/json", "cache-control": status === 200 ? "public, max-age=30" : "no-store" },
    });
  // Versioned, so a change to the answer's shape takes effect at once instead of after the old copy expires.
  const cache = await caches.open("madrid-v2");
  const key = new Request(new URL("/api/madrid", request.url).toString());
  const hit = await cache.match(key);
  if (hit && Number(hit.headers.get("x-fresh-until")) > Date.now()) return reply(await hit.text());
  try {
    const res = await fetch(matchesUrl(), { headers: { "X-Auth-Token": env.FOOTBALL_DATA_KEY } });
    if (!res.ok) throw new Error(`football-data ${res.status}`);
    const day = parseMatches(await res.json());
    const body = JSON.stringify(day);
    const ttl = freshFor(day);
    const stored = new Response(body, {
      headers: {
        "content-type": "application/json",
        "cache-control": `public, max-age=${Math.max(ttl, 86400)}`, // kept a day, so a stale answer can stand in during an outage
        "x-fresh-until": String(Date.now() + ttl * 1000),
      },
    });
    ctx.waitUntil(cache.put(key, stored));
    return reply(body);
  } catch (err) {
    console.error("madrid", err);
    // football-data.org is down or rate-limited: the last answer beats no answer.
    return hit ? reply(await hit.text()) : reply("null", 502);
  }
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/madrid") return madrid(request, env, ctx);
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
