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

function Score() {
  const rows = [
    ["robots.txt allows GPTBot", "pass"],
    ["llms.txt present", "pass"],
    ["Structured data", "warn"],
    ["Server-rendered content", "pass"],
    ["Canonical tags", "pass"],
  ];
  return (
    <div className="cover-score">
      <div className="gauge">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" pathLength="100" className="track" />
          <circle cx="60" cy="60" r="50" pathLength="100" className="value" strokeDasharray="87 100" />
        </svg>
        <b>87</b>
        <small>GEO score</small>
      </div>
      <ul>
        {rows.map(([label, state]) => (
          <li key={label} data-state={state}>
            <i />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Terminal() {
  return (
    <div className="cover-terminal">
      <p>
        <span className="prompt">$</span> search "rust ownership"
      </p>
      <p className="dim">indexed 20,000+ articles · parallel</p>
      <p>
        <span className="hit">1.</span> Rust (programming language) <span className="dim">&lt; 1 ms</span>
      </p>
      <p>
        <span className="hit">2.</span> Memory safety <span className="dim">&lt; 1 ms</span>
      </p>
      <p>
        <span className="hit">3.</span> Affine type system <span className="dim">&lt; 1 ms</span>
      </p>
      <p>
        <span className="prompt">$</span> <span className="caret" />
      </p>
    </div>
  );
}

function Grid() {
  const cells = Array.from({ length: 96 }, (_, i) => {
    const on = (i * 37) % 11 < 3;
    return <span key={i} data-on={on} style={{ animationDelay: `${(i * 0.137) % 3}s` }} />;
  });
  return (
    <div className="cover-grid">
      <div className="cells">{cells}</div>
      <div className="cover-caption">agent paid in USDC · sandbox ready</div>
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
      {project.cover === "score" && <Score />}
      {project.cover === "terminal" && <Terminal />}
      {project.cover === "grid" && <Grid />}
      {project.cover === "channels" && <Audit />}
    </div>
  );
}
