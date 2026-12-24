import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Project } from "@/data/profile";

// Drawn covers for projects that have no screen recording.
// Who speaks when on the call, in bars. The buyer cuts in at the end.
const TURNS: ["you" | "buyer", number][] = [
  ["you", 14],
  ["buyer", 8],
  ["you", 17],
  ["buyer", 13],
];

function callBars() {
  const bars: { who: "you" | "buyer"; h: number }[] = [];
  let i = 0;
  for (const [who, n] of TURNS) {
    for (let k = 0; k < n; k++, i++) {
      const swell = Math.sin((Math.PI * (k + 0.5)) / n);
      const grain = Math.abs(0.6 * Math.sin(i * 1.7) + 0.4 * Math.cos(i * 0.63));
      bars.push({ who, h: 0.2 + 0.8 * swell * (0.35 + 0.65 * grain) });
    }
  }
  return bars;
}
const CALL = callBars();

// One speaker's track: loud on their turns, a noise floor on the other's. Two copies scroll as one loop.
function Track({ who }: { who: "you" | "buyer" }) {
  const bars = [...CALL, ...CALL].map((b, i) => (
    <span key={i} style={{ height: `${b.who === who ? b.h * 100 : 7}%` }} />
  ));
  return (
    <div className="track" data-who={who}>
      <span className="who">{who === "you" ? "You" : "Buyer"}</span>
      <div className="wave">
        <div className="reel">{bars}</div>
      </div>
    </div>
  );
}

function Call({ live }: { live: boolean }) {
  const [seconds, setSeconds] = useState(134);
  useEffect(() => {
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [live]);
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="cover-call">
      <div className="cover-row">
        <span>
          <span className="live-dot" /> Live call
        </span>
        <span>{clock}</span>
      </div>
      <div className="tracks">
        <Track who="you" />
        <Track who="buyer" />
      </div>
      <p className="call-line">
        <span>Buyer</span> &ldquo;Honestly, we pay less for this today.&rdquo;
      </p>
      <ul className="call-score">
        <li>
          <small>Discovery</small>
          <b>8</b>
        </li>
        <li>
          <small>Objections</small>
          <b>9</b>
        </li>
        <li>
          <small>Closing</small>
          <b>7</b>
        </li>
      </ul>
    </div>
  );
}

// Queries the search cover types, with what the index returns for each.
const QUERIES: { q: string; ms: string; hits: [string, number][] }[] = [
  {
    q: "rust ownership",
    ms: "0.41",
    hits: [
      ["Rust (programming language)", 0.94],
      ["Ownership (computer science)", 0.81],
      ["Affine type system", 0.62],
    ],
  },
  {
    q: "bzip2 compression",
    ms: "0.37",
    hits: [
      ["Bzip2", 0.97],
      ["Burrows–Wheeler transform", 0.78],
      ["Huffman coding", 0.55],
    ],
  },
  {
    q: "inverted index",
    ms: "0.29",
    hits: [
      ["Inverted index", 0.96],
      ["Search engine indexing", 0.84],
      ["Tf–idf", 0.67],
    ],
  },
];
const HOLD = 34; // steps a query's results stay up before the next is typed

// Where the typing is at a given step: which query, and how much of it is typed.
function searchAt(step: number) {
  const cycle = QUERIES.reduce((n, q) => n + q.q.length + HOLD, 0);
  let t = step % cycle;
  for (let i = 0; i < QUERIES.length; i++) {
    const len = QUERIES[i]!.q.length;
    if (t < len + HOLD) return { i, typed: Math.min(t, len) };
    t -= len + HOLD;
  }
  return { i: 0, typed: 0 };
}

function Search({ live }: { live: boolean }) {
  // Start with the first query typed out, so the still cover reads complete.
  const [step, setStep] = useState(QUERIES[0]!.q.length);
  useEffect(() => {
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => s + 1), 80);
    return () => clearInterval(id);
  }, [live]);
  const { i, typed } = searchAt(step);
  const query = QUERIES[i]!;
  const done = typed === query.q.length;
  // While the next query is typed, the last one's hits stay up, dimmed.
  const shown = done ? query : QUERIES[(i + QUERIES.length - 1) % QUERIES.length]!;

  return (
    <div className="cover-search">
      <div className="cover-row">
        <span>enwiki · 20,000+ articles</span>
        <span>inverted index</span>
      </div>
      <div className="query">
        <span className="prompt">search</span>
        {query.q.slice(0, typed)}
        <span className="caret" />
      </div>
      <ol className="hits" key={shown.q} data-stale={!done}>
        {shown.hits.map(([title, score], r) => (
          <li key={title} style={{ "--i": r } as CSSProperties}>
            <span className="rank">{r + 1}</span>
            <span className="title">{title}</span>
            <b style={{ "--w": score } as CSSProperties} />
            <em>{score.toFixed(2)}</em>
          </li>
        ))}
      </ol>
      <div className="cover-row">
        <span>{done ? `3 hits in ${query.ms} ms` : "searching…"}</span>
        <span className="accent">Rayon · 8 threads</span>
      </div>
    </div>
  );
}

// ExoShell: agents rent sandboxes on a grid and pay per run.
const CELLS = 40;
const AGENTS = ["7f2a", "c91e", "04bd", "e3a7", "5d10", "a8f3"];
interface Run {
  id: number;
  agent: string;
  cell: number;
  cost: number;
}
interface GridState {
  t: number;
  seed: number;
  until: number[]; // per cell: the tick its current run ends
  ledger: Run[];
  runs: number;
  spent: number;
}

function nextRun(s: GridState): GridState {
  let seed = s.seed;
  const rand = () => (seed = (seed * 48271) % 2147483647);
  const t = s.t + 1;
  const idle = s.until.map((u, c) => (u <= t ? c : -1)).filter((c) => c >= 0);
  const cell = idle[rand() % idle.length] ?? 0;
  const run = {
    id: s.runs,
    agent: AGENTS[rand() % AGENTS.length]!,
    cell,
    cost: (1 + (rand() % 9)) / 1000,
  };
  const until = s.until.slice();
  until[cell] = t + 8 + (rand() % 9);
  return {
    t,
    seed,
    until,
    ledger: [run, ...s.ledger].slice(0, 4),
    runs: s.runs + 1,
    spent: s.spent + run.cost,
  };
}

function startGrid(): GridState {
  let s: GridState = {
    t: 0,
    seed: 20260,
    until: Array(CELLS).fill(0),
    ledger: [],
    runs: 0,
    spent: 0,
  };
  for (let k = 0; k < 16; k++) s = nextRun(s); // open on a grid that is already busy
  return { ...s, runs: s.runs + 1263, spent: s.spent + 5.81 };
}

function Grid({ live }: { live: boolean }) {
  const [s, setS] = useState(startGrid);
  useEffect(() => {
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setS(nextRun), 900);
    return () => clearInterval(id);
  }, [live]);
  const running = s.until.filter((u) => u > s.t).length;

  return (
    <div className="cover-exo">
      <div className="cover-row">
        <span>Sandbox grid · Arc</span>
        <span>x402 · USDC</span>
      </div>
      <div className="exo-body">
        <div className="cells">
          {s.until.map((u, c) => (
            <span key={c} data-on={u > s.t} />
          ))}
        </div>
        <ol className="ledger">
          {s.ledger.map((r) => (
            <li key={r.id}>
              <span>
                {r.agent} <i>→</i> sbx-{String(r.cell).padStart(2, "0")}
              </span>
              <em>{r.cost.toFixed(3)}</em>
            </li>
          ))}
        </ol>
      </div>
      <div className="cover-row">
        <span>
          {running} running · {s.runs.toLocaleString("en-US")} runs
        </span>
        <span className="accent">{s.spent.toFixed(3)} USDC paid</span>
      </div>
    </div>
  );
}

// Share of answers per engine: yours, and the leading competitor's. Where they lead is a content gap.
const ENGINES: [string, number, number][] = [
  ["Google", 72, 61],
  ["ChatGPT", 41, 68],
  ["Perplexity", 86, 70],
  ["Gemini", 38, 57],
  ["Claude", 55, 74],
];

function Audit() {
  const gaps = ENGINES.filter(([, you, rival]) => rival > you).length;
  return (
    <div className="cover-audit">
      <div className="cover-row">
        <span>AI visibility audit</span>
        <span>SEO · AEO · GEO</span>
      </div>
      <ul>
        {ENGINES.map(([name, you, rival], i) => (
          <li key={name} style={{ "--i": i } as CSSProperties}>
            <span>{name}</span>
            <div className="meter">
              <b style={{ width: `${you}%` }} />
              {rival > you && <i style={{ left: `${you}%`, width: `${rival - you}%` }} />}
              <u style={{ left: `${rival}%` }} />
            </div>
            <em>{you}</em>
          </li>
        ))}
      </ul>
      <div className="cover-row">
        <span className="legend">
          <span data-key="you">You</span>
          <span data-key="rival">Leader</span>
          <span data-key="gap">Gap</span>
        </span>
        <span className="accent">{gaps} gaps found</span>
      </div>
    </div>
  );
}

function Video({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (inView && !reduced) el.play().catch(() => {});
    else el.pause();
  }, [inView]);

  return (
    <video
      ref={ref}
      src={inView ? src : undefined}
      muted
      loop
      playsInline
      preload="none"
      aria-label={`Screen recording of ${title}`}
    />
  );
}

// Whether the cover is on screen now, and whether it has been yet (reveals play once).
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const on = !!e?.isIntersecting;
        setInView(on);
        if (on) setSeen(true);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView, seen] as const;
}

export default function Cover({ project }: { project: Project }) {
  const [ref, inView, seen] = useInView<HTMLDivElement>();
  if (project.video) return <div className="cover">{<Video src={project.video} title={project.title} />}</div>;
  return (
    <div ref={ref} className="cover" data-in={inView} data-seen={seen} aria-hidden="true">
      {project.cover === "waveform" && <Call live={inView} />}
      {project.cover === "terminal" && <Search live={inView} />}
      {project.cover === "grid" && <Grid live={inView} />}
      {project.cover === "channels" && <Audit />}
    </div>
  );
}
