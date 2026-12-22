import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { FEED_URL, parseFeed } from "./src/lib/feed";
import { CALENDAR_URL, USER_URL, parseCalendar, parseUser } from "./src/lib/github";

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
