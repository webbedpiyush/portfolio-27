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
    linkedin: "https://www.linkedin.com/in/piyush-tiwari-89543b260/",
    x: "https://x.com/piyushhcodes",
    blog: "https://blog.piyushtiwari.engineer",
    source: "https://github.com/webbedpiyush/portfolio-27",
  },
};

export const stats = [
  { value: "$500K", label: "ARR in six months, MVP to revenue" },
  { value: "6 h", label: "clinical audio streams, zero data loss" },
  { value: "20k+", label: "Wikipedia articles indexed in Rust" },
  { value: "4", label: "engineers led on a YC-backed squad" },
];

export type Cover = "waveform" | "score" | "terminal" | "grid";

export interface Project {
  slug: string;
  title: string;
  year: string;
  tagline: string;
  description: string;
  stack: string[];
  live?: string;
  code?: string;
  video?: string;
  cover?: Cover;
  featured?: boolean;
}

export const projects: Project[] = [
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
    cover: "waveform",
    featured: true,
  },
  {
    slug: "clonvo",
    title: "Clonvo",
    year: "2026",
    tagline: "Score any URL for search and AI",
    description:
      "A generative engine optimization auditor. An SSRF-protected fetcher pulls 100+ DOM nodes, scores LLM crawlability against 95 criteria and streams results to the UI over Server-Sent Events, with quotas and rate limiting in Postgres.",
    stack: ["Next.js", "Drizzle ORM", "PostgreSQL", "SSE"],
    code: "https://github.com/webbedpiyush/clonvo-public",
    cover: "score",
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

export const education = [
  {
    org: "Gurugram University",
    note: "Gurugram, Haryana",
    role: "B.Sc. Computer Science (Cyber Security)",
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
