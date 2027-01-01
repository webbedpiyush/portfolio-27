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

// Football: a tactics board playing one Real Madrid counter-attack, from the back into the net.
// Pitch in metres (105 × 68), attacking left to right.
const HOME: [number, number][] = [
  [5, 34],
  [20, 10],
  [17, 26],
  [17, 42],
  [20, 58],
  [36, 34],
  [42, 20],
  [42, 50],
  [60, 12],
  [62, 34],
  [60, 56],
];
const AWAY: [number, number][] = [
  [101, 34],
  [86, 16],
  [84, 29],
  [84, 41],
  [86, 54],
  [72, 26],
  [72, 44],
];
// The ball: centre-back, holding midfielder, out to the left winger, a carry, a cross, the finish.
const BALL: [number, number][] = [
  [17, 42],
  [36, 34],
  [60, 12],
  [84, 9],
  [93, 37],
  [105, 32],
];
// When the ball reaches each point, as a fraction of the loop.
const BALL_AT = [0.08, 0.2, 0.36, 0.56, 0.68, 0.74];
const LOOP = "8s";

function pitchMotion() {
  const seg = BALL.slice(1).map(([x, y], i) => Math.hypot(x - BALL[i]![0], y - BALL[i]![1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let run = 0;
  const points = [0, 0, ...seg.map((d) => (run += d) / total)];
  points[points.length - 1] = 1;
  return {
    path: "M" + BALL.map(([x, y]) => `${x} ${y}`).join(" L"),
    keyPoints: [...points, 1].map((n) => n.toFixed(4)).join(";"),
    keyTimes: [0, ...BALL_AT, 1].join(";"),
  };
}
const MOTION = pitchMotion();

// A player who makes a run during the move, then jogs back for the next one.
function Runner({ from, to, leave, arrive }: { from: [number, number]; to: [number, number]; leave: number; arrive: number }) {
  return (
    <g>
      <circle r="2.1" className="home" />
      <animateMotion
        dur={LOOP}
        repeatCount="indefinite"
        path={`M${from[0]} ${from[1]} L${to[0]} ${to[1]}`}
        keyPoints="0;0;1;1;0"
        keyTimes={`0;${leave};${arrive};0.9;1`}
        calcMode="linear"
      />
    </g>
  );
}

function Pitch({ live }: { live: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // A still frame mid-move: the cross on its way to the striker.
      svg.pauseAnimations();
      svg.setCurrentTime(8 * 0.63);
      return;
    }
    if (live) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [live]);

  const runners = new Set(["60,12", "62,34"]);
  return (
    <div className="cover-pitch">
      <svg ref={ref} viewBox="-6 -14 117 96" preserveAspectRatio="xMidYMid meet">
        <g className="lines">
          <rect x="0" y="0" width="105" height="68" />
          <line x1="52.5" y1="0" x2="52.5" y2="68" />
          <circle cx="52.5" cy="34" r="9.15" />
          <rect x="0" y="13.85" width="16.5" height="40.3" />
          <rect x="88.5" y="13.85" width="16.5" height="40.3" />
          <rect x="0" y="24.85" width="5.5" height="18.3" />
          <rect x="99.5" y="24.85" width="5.5" height="18.3" />
          <rect x="-2" y="30.34" width="2" height="7.32" />
          <rect x="105" y="30.34" width="2" height="7.32" />
        </g>
        <rect x="105" y="30.34" width="2" height="7.32" className="net">
          <animate attributeName="opacity" dur={LOOP} repeatCount="indefinite" values="0;0;1;0;0" keyTimes="0;0.74;0.75;0.88;1" />
        </rect>
        <path d={MOTION.path} className="move" />
        {AWAY.map(([x, y]) => (
          <circle key={`a${x},${y}`} cx={x} cy={y} r="2.1" className="away" />
        ))}
        {HOME.filter(([x, y]) => !runners.has(`${x},${y}`)).map(([x, y]) => (
          <circle key={`h${x},${y}`} cx={x} cy={y} r="2.1" className="home" />
        ))}
        <Runner from={[60, 12]} to={[84, 9]} leave={0.36} arrive={0.56} />
        <Runner from={[62, 34]} to={[93, 37]} leave={0.4} arrive={0.66} />
        <g>
          <circle r="1.15" className="ball" />
          <animateMotion
            dur={LOOP}
            repeatCount="indefinite"
            path={MOTION.path}
            keyPoints={MOTION.keyPoints}
            keyTimes={MOTION.keyTimes}
            calcMode="linear"
          />
        </g>
        <text x="52.5" y="36" className="goal">
          GOAL
          <animate attributeName="opacity" dur={LOOP} repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.74;0.76;0.88;0.93;1" />
        </text>
      </svg>
      <div className="cover-row top">
        <span>Matchday · Bernabéu</span>
        <span>Counter-attack</span>
      </div>
      <div className="cover-row bottom">
        <span>4-3-3</span>
        <span className="gold">¡Hala Madrid!</span>
      </div>
    </div>
  );
}

// Promptu: your screen shows the script scrolling under the notch; the shared screen shows nothing.
const SCRIPT: { text: string; kind?: "cue" | "head" }[] = [
  { text: "# Intro", kind: "head" },
  { text: "Hi all, thanks for joining." },
  { text: "[look at the lens]", kind: "cue" },
  { text: "Three things to cover today." },
  { text: "First, where we are on launch." },
  { text: "(pause)", kind: "cue" },
  { text: "# Numbers", kind: "head" },
  { text: "Signups doubled in March." },
  { text: "[slide 4]", kind: "cue" },
  { text: "Churn is down to 2%." },
];

function Prompter({ live }: { live: boolean }) {
  const lines = [...SCRIPT, ...SCRIPT];
  return (
    <div className="cover-prompter" data-live={live}>
      <div className="cover-row">
        <span>Prompter · 150 wpm</span>
        <span className="accent">Hidden from share</span>
      </div>
      <div className="screens">
        <figure className="screen">
          <i className="notch" />
          <div className="panel">
            <div className="script">
              {lines.map((l, i) => (
                <span key={i} data-kind={l.kind}>
                  {l.text}
                </span>
              ))}
            </div>
            <b className="progress" />
          </div>
          <figcaption>Your screen</figcaption>
        </figure>
        <figure className="screen shared">
          <i className="notch" />
          <figcaption>What the call sees</figcaption>
        </figure>
      </div>
      <div className="cover-row">
        <span>⌃⌥ Space · pause</span>
        <span>macOS · Windows · Linux</span>
      </div>
    </div>
  );
}

// cache22: commands hit a hash table in one event loop; a session key expires on its own.
// Buckets use the same FNV-1a hash as the server (hash.c), over 16 buckets.
function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
const BUCKETS = 16;
const bucketOf = (key: string) => fnv1a(key) % BUCKETS;
// Keys already in the table, so the buckets read as a live cache.
const RESIDENT = Array.from({ length: 22 }, (_, i) => `/cache/page:${i * 7 + 3}`);
interface Op {
  cmd?: string;
  reply?: string;
  event?: string;
  key: string;
  op?: "add" | "del";
}
const OPS: Op[] = [
  { cmd: 'insert /users/alice {"name":"Alice"}', reply: "200 OK", key: "/users/alice", op: "add" },
  { cmd: "select /users/alice", reply: '200 {"name":"Alice"}', key: "/users/alice" },
  { cmd: "insert /sessions/8f3a alice", reply: "200 OK", key: "/sessions/8f3a", op: "add" },
  { cmd: "expire /sessions/8f3a 2", reply: "200 OK", key: "/sessions/8f3a" },
  { cmd: 'insert /users/bob {"name":"Bob"}', reply: "200 OK", key: "/users/bob", op: "add" },
  { cmd: "ttl /sessions/8f3a", reply: "200 1", key: "/sessions/8f3a" },
  { event: "/sessions/8f3a expired", key: "/sessions/8f3a", op: "del" },
  { cmd: "select /sessions/8f3a", reply: "404 Not found", key: "/sessions/8f3a" },
  { cmd: "delete /users/bob", reply: "200 OK", key: "/users/bob", op: "del" },
  { cmd: "delete /users/alice", reply: "200 OK", key: "/users/alice", op: "del" },
];

// The keys in the table after `step` operations (the script adds and removes the same keys, so it loops).
function keysAt(step: number) {
  const keys = new Set(RESIDENT);
  for (let i = 0; i < step % OPS.length; i++) {
    const o = OPS[i]!;
    if (o.op === "add") keys.add(o.key);
    if (o.op === "del") keys.delete(o.key);
  }
  return keys;
}

function Cache({ live }: { live: boolean }) {
  // The still cover shows the table mid-script: three lines logged, the session key still alive.
  const [step, setStep] = useState(6);
  useEffect(() => {
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => s + 1), 1100);
    return () => clearInterval(id);
  }, [live]);

  const at = step % OPS.length;
  const current = OPS[(at + OPS.length - 1) % OPS.length]!; // the op that just ran
  const keys = keysAt(step);
  const chains: string[][] = Array.from({ length: BUCKETS }, () => []);
  // Keys from the script go first in their bucket, so they're never cut off by the 4-dot limit.
  for (const k of keys) {
    const chain = chains[bucketOf(k)]!;
    if (k.startsWith("/cache/")) chain.push(k);
    else chain.unshift(k);
  }
  const hot = bucketOf(current.key);
  const log = [4, 3, 2, 1].map((back) => ({ n: step - back, o: OPS[(step - back + OPS.length * 4) % OPS.length]! }));

  return (
    <div className="cover-cache">
      <div className="cover-row">
        <span>cache22 · 127.0.0.1:12049</span>
        <span>poll() · 1 thread</span>
      </div>
      <ol className="cache-log">
        {log.map(({ n, o }) => (
          <li key={n} data-event={!!o.event} data-miss={o.reply?.startsWith("404")}>
            {o.event ? (
              <span className="cache-cmd">expired {o.key}</span>
            ) : (
              <>
                <span className="cache-cmd">{o.cmd}</span>
                <span className="cache-reply">{o.reply}</span>
              </>
            )}
          </li>
        ))}
      </ol>
      <div className="cache-buckets">
        {chains.map((chain, b) => (
          <div key={b} className="bucket" data-hot={b === hot}>
            {chain.slice(0, 4).map((k) => (
              <i key={k} data-mine={!k.startsWith("/cache/")} data-hit={k === current.key} />
            ))}
          </div>
        ))}
      </div>
      <div className="cover-row">
        <span>~250k reads/s · 1M keys</span>
        <span className="accent">FNV-1a · lazy + active TTL</span>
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

export default function Cover({ project }: { project: Pick<Project, "title" | "video" | "cover"> }) {
  const [ref, inView, seen] = useInView<HTMLDivElement>();
  if (project.video) return <div className="cover">{<Video src={project.video} title={project.title} />}</div>;
  return (
    <div ref={ref} className="cover" data-in={inView} data-seen={seen} aria-hidden="true">
      {project.cover === "waveform" && <Call live={inView} />}
      {project.cover === "terminal" && <Search live={inView} />}
      {project.cover === "grid" && <Grid live={inView} />}
      {project.cover === "channels" && <Audit />}
      {project.cover === "pitch" && <Pitch live={inView} />}
      {project.cover === "prompter" && <Prompter live={inView} />}
      {project.cover === "buckets" && <Cache live={inView} />}
    </div>
  );
}
