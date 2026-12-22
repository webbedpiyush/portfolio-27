import { useEffect, useRef, useState } from "react";
import type { Project } from "@/data/profile";

// Drawn covers for projects that have no screen recording.
function Waveform() {
  const bars = Array.from({ length: 48 }, (_, i) => {
    const h = 18 + 62 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17));
    return <span key={i} style={{ height: `${h}%`, animationDelay: `${(i % 12) * -0.11}s` }} />;
  });
  return (
    <div className="cover-waveform">
      <div className="cover-caption">
        <span className="live-dot" /> LIVE · buyer is interrupting
      </div>
      <div className="bars">{bars}</div>
      <div className="cover-caption right">Score 8 / 10 · objection handled</div>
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

function Channels() {
  const rows: [string, number][] = [
    ["Google", 72],
    ["ChatGPT", 54],
    ["Perplexity", 86],
    ["Gemini", 40],
    ["Claude", 62],
  ];
  return (
    <div className="cover-channels">
      <div className="cover-caption">AI visibility audit</div>
      <ul>
        {rows.map(([label, w], i) => (
          <li key={label}>
            <span>{label}</span>
            <b style={{ width: `${w}%`, animationDelay: `${i * 0.12}s` }} />
          </li>
        ))}
      </ul>
      <div className="cover-caption right">SEO · AEO · GEO</div>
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

export default function Cover({ project }: { project: Project }) {
  if (project.video) return <div className="cover">{<Video src={project.video} title={project.title} />}</div>;
  return (
    <div className="cover" aria-hidden="true">
      {project.cover === "waveform" && <Waveform />}
      {project.cover === "score" && <Score />}
      {project.cover === "terminal" && <Terminal />}
      {project.cover === "grid" && <Grid />}
      {project.cover === "channels" && <Channels />}
    </div>
  );
}
