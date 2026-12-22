# portfolio-27

Personal site of Piyush Tiwari: [piyushtiwari.engineer](https://piyushtiwari.engineer).

A single page with an interactive dotted globe (pinned on New Delhi, with arcs to where the work shipped), selected projects, writing pulled live from the [devlog](https://blog.piyushtiwari.engineer), and career history. ⌘K / Ctrl K opens a command menu.

## Stack

- React 19 + Vite, plain CSS, no UI framework
- Globe: a small canvas 2D renderer (`src/components/Globe.tsx`); land dots are sampled from Natural Earth 1:110m (public domain, via `world-atlas`) by `bun run land-dots`
- Hosting: a Cloudflare Worker with static assets; `worker/index.ts` serves `/api/articles` by parsing the blog's RSS feed
- Fonts: Instrument Serif, Geist, Geist Mono (all SIL OFL, self-hosted via Fontsource)

## Develop

```bash
bun install
bun dev          # Vite dev server; /api/articles is served by a dev middleware
bun run preview  # production build behind the real Worker (wrangler dev)
bun run deploy   # build and deploy to Cloudflare
```

Content lives in `src/data/profile.ts`.

## Credits

The idea of a globe-first personal site was inspired by [Catalyst](https://github.com/BSoDium/Catalyst) by Elliot Négrel-Jerzy. No code, design files or content from Catalyst are used here.
