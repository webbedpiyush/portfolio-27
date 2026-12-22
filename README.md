# portfolio-27

Personal site of Piyush Tiwari: [piyushtiwari.engineer](https://piyushtiwari.engineer).

A single page with an interactive dotted globe (pinned on New Delhi, with arcs to where the work shipped), selected projects, writing pulled live from the [devlog](https://blog.piyushtiwari.engineer), and career history. ⌘K / Ctrl K opens a command menu.

## Stack

- React 19 + Vite, plain CSS, no UI framework
- Globe: a canvas renderer with a pixel pass (`src/components/Globe.tsx`), lit by the real position of the sun; land is a 0.5° mask built from Natural Earth by `bun run land-mask`
- Activity: [neon-activity-graph](https://github.com/BSoDium/Neon-activity-graph) (MIT) over GitHub's public contribution calendar
- Hosting: a Cloudflare Worker with static assets; `worker/index.ts` serves `/api/articles` (the devlog's RSS) and `/api/activity` (GitHub contributions)
- Fonts: Instrument Serif, Geist, Geist Mono, Source Serif 4 (all SIL OFL, self-hosted via Fontsource)

## Develop

```bash
bun install
bun dev          # Vite dev server; /api/articles is served by a dev middleware
bun run preview  # production build behind the real Worker (wrangler dev)
bun run deploy   # build and deploy to Cloudflare
```

Content lives in `src/data/profile.ts`.

## Credits

- Design direction inspired by [Catalyst](https://github.com/BSoDium/Catalyst) by Elliot Négrel-Jerzy: its ideas and design principles, implemented here from scratch.
- Coastline and border data, and their decoder, from Catalyst's [`@catalyst/geodata`](https://github.com/BSoDium/Catalyst/tree/main/packages/geodata) (MIT, see `src/vendor/geodata/LICENSE`), derived from Natural Earth (public domain).
- The activity graph is [neon-activity-graph](https://github.com/BSoDium/Neon-activity-graph) (MIT), by the same author.
