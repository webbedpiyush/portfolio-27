export const profile = {
  first: "Piyush",
  last: "Tiwari",
  handle: "webbedpiyush",
  role: "Software engineer",
  city: "New Delhi",
  country: "India",
  coords: { lat: 28.6139, lon: 77.209 },
  timeZone: "Asia/Kolkata",
  email: "piyushtiwarindls220@gmail.com",
  intro:
    "I ship products from zero to one: real-time voice pipelines, healthcare SaaS, and AI tools people actually enjoy using.",
  bio: "Full-stack engineer leaning backend. At Attack Capital (YC) I helped take a healthcare product from MVP to $500K ARR in six months, then led the squad that kept it running. Outside work I write Rust for fun, build things with LLMs, and keep a devlog.",
  links: {
    github: "https://github.com/webbedpiyush",
    linkedin: "https://www.linkedin.com/in/piyushtiwarihq/",
    x: "https://x.com/piyushhcodes",
    blog: "https://blog.piyushtiwari.engineer",
    source: "https://github.com/webbedpiyush/portfolio-27",
    studio: "https://distribution.studio",
    studioBlog: "https://distribution.studio/blog",
  },
};

export const stats = [
  { value: "$500K", label: "ARR in six months, MVP to revenue" },
  { value: "6 h", label: "clinical audio streams, zero data loss" },
  { value: "20k+", label: "Wikipedia articles indexed in Rust" },
  { value: "4", label: "engineers led on a YC-backed squad" },
];

export type Cover = "waveform" | "terminal" | "grid" | "channels" | "pitch" | "prompter" | "buckets";

export interface Project {
  slug: string;
  title: string;
  year: string;
  tagline: string;
  description: string;
  stack: string[];
  live?: string;
  code?: string;
  /** A write-up on the devlog. */
  post?: string;
  video?: string;
  cover?: Cover;
  featured?: boolean;
}

export const projects: Project[] = [
  {
    slug: "promptu",
    title: "Promptu",
    year: "2026",
    tagline: "An invisible teleprompter for calls and recordings",
    description:
      "A teleprompter that sits under your camera so you keep eye contact while you read. On Windows and macOS it stays out of screen shares, screenshots and recordings (WDA_EXCLUDEFROMCAPTURE, sharingType = .none). On a MacBook it docks into the notch as a non-activating panel, so pausing it never pulls focus from Zoom or Keynote. Scripts are Markdown files with [cues], scrolling at a set words per minute, with global shortcuts and a tray menu. One codebase ships installers for macOS, Windows and Linux from CI, and the landing page has a live demo that flips between your screen and what the call sees.",
    stack: ["Rust", "Tauri 2", "TypeScript", "AppKit / Win32", "GitHub Actions"],
    live: "https://promptu.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/promptu",
    post: "https://blog.piyushtiwari.engineer/posts/promptu-invisible-teleprompter/",
    cover: "prompter",
    featured: true,
  },
  {
    slug: "cache22",
    title: "cache22",
    year: "2027",
    tagline: "An in-memory database in C, measured against Redis",
    description:
      "A Redis-style key-value server written from scratch in C, one commit per step, starting from Dr Jonas Birch's \"faster than Redis\" streams. A single-threaded poll() event loop with per-client buffers and backpressure, so pipelined commands batch and a slow reader can't stall anyone. A hand-written FNV-1a hash table made reads 33× faster than the linear baseline at 40,000 keys and keeps them flat up to a million. Key expiry works like Redis: lazy on every lookup, plus a min-heap that sets the poll() timeout, capped per loop turn so a mass expiry can't stall other clients. Benchmarked against Redis 8 with the same load generator: about a tie on a narrow test. 29 end-to-end tests run on Linux and macOS in CI.",
    stack: ["C", "POSIX sockets", "poll()", "Hash table", "GitHub Actions"],
    code: "https://github.com/webbedpiyush/cache22",
    cover: "buckets",
    featured: true,
  },
  {
    slug: "distribution-studio",
    title: "Distribution Studio",
    year: "2026",
    tagline: "An AI CMO for search and AI citations",
    description:
      "AI CMO software. Paste a URL and it audited your SEO, AEO and GEO visibility, found the content gaps competitors were winning on, and launched campaigns across Google, ChatGPT, Perplexity, Reddit, LinkedIn and email.",
    stack: ["Next.js 16", "React 19", "Neon Postgres", "Drizzle ORM", "Tailwind CSS v4"],
    live: "https://distribution.studio",
    cover: "channels",
    featured: true,
  },
  {
    slug: "pitchperfect",
    title: "PitchPerfect AI",
    year: "2026",
    tagline: "A sales coach that talks back",
    description:
      "A multimodal sales simulator. Raw PCM audio and screen-share frames stream over WebSockets straight to the Gemini Live API, so the AI buyer interrupts, objects and reads your slides in real time, then grades the call against a rubric.",
    stack: ["Next.js", "Gemini Live API", "WebSockets", "Structured Outputs"],
    live: "https://pitch.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/sales-gemini",
    post: "https://blog.piyushtiwari.engineer/posts/pitchperfect-ai-gemini-live-sales-coach/",
    cover: "waveform",
    featured: true,
  },
  {
    slug: "text-search-engine",
    title: "Rust Text Search Engine",
    year: "2026",
    tagline: "Sub-millisecond search over Wikipedia",
    description:
      "Indexes 20,000+ Wikipedia articles straight from compressed XML dumps: streaming bzip2 decompression, an O(1)-memory SAX parser state machine, and an inverted index built in parallel with Rayon.",
    stack: ["Rust", "Rayon", "Bzip2", "Inverted index"],
    code: "https://github.com/webbedpiyush/text-search-engine",
    cover: "terminal",
    featured: true,
  },
  {
    slug: "exoshell",
    title: "ExoShell",
    year: "2026",
    tagline: "Pay-per-execution compute for AI agents",
    description:
      "A decentralized compute grid where autonomous agents rent ephemeral sandboxes and pay per run in USDC on the Arc network over the x402 protocol. Built for the Agentic Commerce on Arc hackathon.",
    stack: ["TypeScript", "x402", "USDC", "AI agents"],
    code: "https://github.com/webbedpiyush/Exo-Shell",
    cover: "grid",
    featured: true,
  },
  {
    slug: "hinata",
    title: "hinata",
    year: "2026",
    tagline: "Geckos that animate themselves",
    description:
      "Procedurally animated geckos on a sunlit rock, with no sprites or keyframes. Each one is a constrained spine steered by a behaviour state machine; feet plant and step with two-bone IK, a diagonal trot emerges from one gait rule, and they bask in drifting light, stalk the flies you drop and wake up at night.",
    stack: ["TypeScript", "Canvas 2D", "Inverse kinematics", "Cloudflare Workers"],
    live: "https://hinata.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/hinata",
    post: "https://blog.piyushtiwari.engineer/posts/hinata-procedurally-animated-geckos/",
    video: "/media/hinata.mp4",
    featured: true,
  },
  {
    slug: "voice-ai",
    title: "Voice AI",
    year: "2024",
    tagline: "A mini Siri for the web",
    description: "A voice assistant in the browser, with Whisper speech recognition running on Cloudflare Workers.",
    stack: ["Next.js", "Cloudflare Workers", "Whisper"],
    live: "https://voice-ai.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/Voice-ai",
    video: "/media/voice-ai.mp4",
  },
  {
    slug: "condense-video",
    title: "Condense Video",
    year: "2024",
    tagline: "Shrink videos by 90%, offline",
    description: "FFmpeg compiled to WebAssembly compresses video in the browser. Nothing is uploaded.",
    stack: ["Next.js", "FFmpeg", "WASM"],
    live: "https://condense-video.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/wasm-project",
    video: "/media/condense-video.mp4",
  },
  {
    slug: "litcalc",
    title: "LitCalc",
    year: "2024",
    tagline: "Draw the problem, get the answer",
    description: "A canvas calculator: sketch an equation, graph or picture and AI solves it right on the canvas.",
    stack: ["Next.js", "Node.js", "AI"],
    live: "https://litcalc-fe.pages.dev",
    code: "https://github.com/webbedpiyush/litCalc-fe",
    video: "/media/litcalc.mp4",
  },
  {
    slug: "cont-imagen",
    title: "Cont Imagen",
    year: "2024",
    tagline: "Images as fast as you type",
    description: "Real-time image generation that redraws as the prompt changes.",
    stack: ["Next.js", "TypeScript", "AI"],
    live: "https://cont-imagen.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/cont_imagen",
    video: "/media/cont-imagen.mp4",
  },
  {
    slug: "surpriseme",
    title: "SurpriseMe",
    year: "2024",
    tagline: "Discover the undiscovered web",
    description: "Sends you to a random site found by its own crawler, which keeps discovering new domains.",
    stack: ["Next.js", "Node.js", "Crawler"],
    live: "https://surprise-me.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/surpriseMe-fe",
    video: "/media/surpriseMe.mp4",
  },
  {
    slug: "ghfetch",
    title: "Easy ghfetch",
    year: "2024",
    tagline: "Download any folder from GitHub",
    description: "Fetch a single file or folder from any branch of any GitHub repository, no clone needed.",
    stack: ["Next.js", "GitHub API"],
    live: "https://ghfetch.piyushtiwari.engineer",
    code: "https://github.com/webbedpiyush/easy-ghfetchWeb",
    video: "/media/ghfetch.mp4",
  },
];

export interface Hobby {
  slug: string;
  title: string;
  kind: string;
  tagline: string;
  description: string;
  tags: string[];
  cover: Cover;
  /** Show Real Madrid's live score or next match. */
  matchday?: boolean;
  /** A small image beside the title, such as a club crest. */
  badge?: { src: string; alt: string };
}

// Life outside the editor. Shown in the Hobbies section.
export const hobbies: Hobby[] = [
  {
    slug: "football",
    title: "Football",
    kind: "Real Madrid",
    tagline: "Real Madrid, always.",
    description:
      "When I'm not shipping, I'm watching football, and that means Real Madrid. European nights are worth every late kick-off from New Delhi, and no lead is safe until the final whistle at the Bernabéu.",
    tags: ["Real Madrid", "LaLiga", "Champions League", "¡Hala Madrid!"],
    cover: "pitch",
    matchday: true,
    badge: { src: "/media/real-madrid.svg", alt: "Real Madrid crest" },
  },
];

export const lab = [
  { title: "One Billion Row Challenge", note: "C++", href: "https://github.com/webbedpiyush/1brc" },
  { title: "Invisible window", note: "Rust · Tauri", href: "https://github.com/webbedpiyush/invisible-window" },
  { title: "Terminal portfolio", note: "Alacritty-style", href: "https://github.com/webbedpiyush/terminal-like-portfolio" },
  { title: "anix-cli", note: "TUI anime player", href: "https://github.com/webbedpiyush/anix-cli" },
];

export const experience = [
  {
    org: "Attack Capital",
    note: "YC-backed · Remote",
    role: "Software Development Engineer",
    start: "Jan 2025",
    end: "Dec 2025",
    summary: "Built and scaled the backends behind healos.ai, powerdialer.ai and openmic.ai for customers in the US and Europe.",
    points: [
      "Took a healthcare SaaS from MVP to $500K ARR in six months, from customer calls to shipped code.",
      "Streamed 6-hour clinical audio recordings with zero data loss into legacy EHR systems, HIPAA and GDPR compliant.",
      "Built low-latency WebSocket state machines for voice agents, with warm and cold call transfers mid-stream.",
      "Cut voice latency across Twilio and SIP trunking, and added STIR/SHAKEN so calls stopped getting flagged as spam.",
      "Went from sole engineer to leading a squad of four, with CI/CD and default-deny Twilio auth against toll fraud.",
    ],
  },
];

// Posts I wrote for the Distribution Studio blog (it has no feed, so they are listed by hand).
export const studioPosts = [
  {
    title: "Distribution Strategy for Startups: How to Pick Channels",
    url: "https://distribution.studio/blog/distribution-strategy-for-startups",
    date: "2026-12-20",
    description:
      "The plan for how buyers find you: the main channels, how to test them cheaply and how to pick the one or two that scale.",
  },
  {
    title: "How Much Does It Cost to Outsource Marketing vs Hiring?",
    url: "https://distribution.studio/blog/how-much-does-a-marketing-team-cost",
    date: "2026-12-10",
    description:
      "From about $2,000 to $50,000+ a month by model and channel, compared with the full cost of an in-house team.",
  },
  {
    title: "12 Directories That Move AI Visibility for SaaS Launches (2026)",
    url: "https://distribution.studio/blog/12-directories-that-moved-the-needle-for-saas-launches-2026",
    date: "2026-07-08",
    description:
      "1,025 launch directories checked against what ChatGPT, Perplexity, Gemini and Claude cite. 12 move AI visibility; the rest don't.",
  },
  {
    title: "LLM Crawler Optimization: How to Make Your Site Visible to AI",
    url: "https://distribution.studio/blog/llm-crawler-optimization-2026",
    date: "2026-07-05",
    description: "Optimizing for GPTBot, PerplexityBot and ClaudeBot, with an llms.txt template and the schema to go with it.",
  },
  {
    title: "AI Citations vs Google Rankings: Why They Rarely Match",
    url: "https://distribution.studio/blog/google-ranking-vs-ai-citation-saas",
    date: "2026-05-30",
    description: "A top ranking doesn't mean AI tools will cite you. What the data shows, and how to work on both.",
  },
  {
    title: "Cloudflare vs. Vercel Redirect: The Real Fix (Tested)",
    url: "https://distribution.studio/blog/cloudflare-vs-vercel-domain-redirect-contradiction",
    date: "2026-05-25",
    description: "Cloudflare drops the www, Vercel keeps it, and the compromise splits your domain authority. The DNS setup that wins.",
  },
];

export const education = [
  {
    org: "Gurugram University",
    note: "Gurugram, Haryana",
    role: "B.Tech Computer Science",
    start: "Oct 2022",
    end: "2026",
    summary: "Data structures & algorithms, operating systems, computer networks, databases, theory of computation, network security.",
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["TypeScript", "Rust", "Python", "C++", "SQL"] },
  { group: "Frameworks", items: ["Next.js", "Node.js", "Express", "Actix-web", "Drizzle ORM", "Rayon"] },
  { group: "Infrastructure", items: ["PostgreSQL", "Redis", "Kafka", "Docker", "AWS", "GCP", "Cloudflare"] },
  { group: "Real-time", items: ["WebSockets", "WebRTC / SIP", "Twilio", "SSE"] },
];

export const languages = [
  { name: "Hindi", level: "Native" },
  { name: "English", level: "Fluent" },
  { name: "Japanese", level: "Anime-level" },
];
