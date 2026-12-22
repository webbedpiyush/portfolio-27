import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { FEED_URL, parseFeed } from "./src/lib/feed";

// In development, serve /api/articles the same way the Worker does in production.
const articlesInDev = (): Plugin => ({
  name: "articles-in-dev",
  configureServer(server) {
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
