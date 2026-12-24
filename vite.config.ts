import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { FEED_URL, parseFeed } from "./src/lib/feed";
import { CALENDAR_URL, USER_URL, parseCalendar, parseUser } from "./src/lib/github";
import { matchesUrl, parseMatches } from "./src/lib/madrid";

// In development, serve /api/* the same way the Worker does in production.
const articlesInDev = (): Plugin => ({
  name: "api-in-dev",
  configureServer(server) {
    server.middlewares.use("/api/activity", async (_req, res) => {
      try {
        const html = await (await fetch(CALENDAR_URL, { headers: { "x-requested-with": "XMLHttpRequest" } })).text();
        const user = await fetch(USER_URL).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ ...parseCalendar(html), profile: parseUser(user) }));
      } catch {
        res.statusCode = 502;
        res.end("null");
      }
    });
    // Needs FOOTBALL_DATA_KEY in the shell; without it the card simply hides its scoreboard.
    server.middlewares.use("/api/madrid", async (_req, res) => {
      try {
        const key = process.env.FOOTBALL_DATA_KEY;
        if (!key) throw new Error("no FOOTBALL_DATA_KEY");
        const r = await fetch(matchesUrl(), { headers: { "X-Auth-Token": key } });
        if (!r.ok) throw new Error(`football-data ${r.status}`);
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(parseMatches(await r.json())));
      } catch {
        res.statusCode = 502;
        res.end("null");
      }
    });
    server.middlewares.use("/api/articles", async (_req, res) => {
      try {
        const xml = await (await fetch(FEED_URL)).text();
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(parseFeed(xml)));
      } catch {
        res.statusCode = 502;
        res.end("[]");
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), articlesInDev()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
