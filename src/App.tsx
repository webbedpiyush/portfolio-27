import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import Globe from "@/components/Globe";
import Sky from "@/components/Sky";
import Cover from "@/components/Cover";
import Matchday from "@/components/Matchday";
import Activity from "@/components/Activity";
import CommandMenu, { type Command } from "@/components/CommandMenu";
import { education, experience, hobbies, lab, languages, profile, projects, skills, stats, studioPosts } from "@/data/profile";
import type { Article } from "@/lib/feed";

const SECTIONS = [
  { id: "work", label: "Work" },
  { id: "writing", label: "Writing" },
  { id: "career", label: "Career" },
  { id: "hobbies", label: "Hobbies" },
  { id: "contact", label: "Contact" },
];

const SOCIALS = [
  { label: "GitHub", href: profile.links.github },
  { label: "LinkedIn", href: profile.links.linkedin },
  { label: "X", href: profile.links.x },
  { label: "Blog", href: profile.links.blog },
];

function useClock(timeZone: string) {
  const fmt = useMemo(
    () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone, hour12: false }),
    [timeZone],
  );
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const id = setInterval(() => setNow(fmt.format(new Date())), 15_000);
    return () => clearInterval(id);
  }, [fmt]);
  return now;
}

function useArticles() {
  const [articles, setArticles] = useState<Article[] | null>(null);
  useEffect(() => {
    fetch("/api/articles")
      .then((r) => (r.ok ? (r.json() as Promise<Article[]>) : []))
      .then(setArticles)
      .catch(() => setArticles([]));
  }, []);
  return articles;
}

// The section that holds the middle of the window, for the header's current mark.
function useCurrentSection(ids: string[]) {
  const [current, setCurrent] = useState<string | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const els = key.split(",").map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return current;
}

// Fades blocks in as they first enter the window; `deps` re-scans after late content (the posts) arrives.
function useReveal(selector: string, deps: unknown[]) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => el.dataset.revealed !== "in");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.revealed = "in";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of els) {
      // Already on screen at load: leave it alone.
      if (!el.dataset.revealed && el.getBoundingClientRect().top < innerHeight) continue;
      el.dataset.revealed = "out";
      io.observe(el);
    }
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type Theme = "light" | "dark";
const THEME_COLOR = { dark: "#0b0b0a", light: "#f5f4ef" } as const;

/** Puts a theme on the page itself, before React renders, so anything reading the CSS colours (the graph, the canvases) sees the new ones. */
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  localStorage.setItem("theme", theme);
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    (document.documentElement.dataset.theme as Theme) ??
    (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
  );
  useEffect(() => applyTheme(theme), [theme]);

  // The new theme grows out of the toggle as a circle, where the browser can draw a view transition.
  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    const commit = () => {
      applyTheme(next);
      flushSync(() => setTheme(next));
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      commit();
      return;
    }
    const button = document.querySelector(".theme-toggle")?.getBoundingClientRect();
    const x = button ? button.left + button.width / 2 : innerWidth - 40;
    const y = button ? button.top + button.height / 2 : 36;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(commit);
    transition.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
  }, []);
  return [theme, toggle] as const;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
const open = (href: string) => window.open(href, "_blank", "noopener");

const DownArrow = () => (
  <svg className="arrow down" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export default function App() {
  const clock = useClock(profile.timeZone);
  const articles = useArticles();
  const [theme, toggleTheme] = useTheme();
  const [menu, setMenu] = useState(false);
  const current = useCurrentSection(SECTIONS.map((x) => x.id));
  useReveal(".stats > div, .section-head, .activity, .year-num, .row, .articles li, .role, .skills > div, .contact", [articles]);

  // Content renders client-side, so honour a #section link once it exists.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenu((m) => !m);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const commands: Command[] = useMemo(
    () => [
      ...SECTIONS.map((s) => ({ id: `s-${s.id}`, group: "Go to", label: s.label, run: () => go(s.id) })),
      ...projects.map((p) => ({
        id: `p-${p.slug}`,
        group: "Projects",
        label: p.title,
        hint: p.tagline,
        run: () => open(p.live ?? p.code ?? profile.links.github),
      })),
      ...(articles ?? []).map((a) => ({
        id: `a-${a.url}`,
        group: "Writing",
        label: a.title,
        hint: formatDate(a.date),
        run: () => open(a.url),
      })),
      ...studioPosts.map((a) => ({
        id: `a-${a.url}`,
        group: "Writing",
        label: a.title,
        hint: `Distribution Studio · ${formatDate(a.date)}`,
        run: () => open(a.url),
      })),
      { id: "l-email", group: "Links", label: "Email me", hint: profile.email, run: () => (location.href = `mailto:${profile.email}`) },
      ...SOCIALS.map((s) => ({ id: `l-${s.label}`, group: "Links", label: s.label, run: () => open(s.href) })),
      { id: "t-theme", group: "Settings", label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`, run: toggleTheme },
    ],
    [articles, theme, toggleTheme],
  );

  const heroRows = [
    { id: "work", label: "Work", count: projects.length },
    { id: "writing", label: "Writing", count: articles ? articles.length + studioPosts.length : undefined },
    { id: "career", label: "Career" },
    { id: "hobbies", label: "Hobbies" },
    { id: "contact", label: "Contact" },
  ];

  // Projects grouped by year, newest first.
  const years = [...new Set(projects.map((p) => p.year))]
    .sort((x, y) => y.localeCompare(x))
    .map((y) => [y, projects.filter((p) => p.year === y)] as const);

  return (
    <>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <header className="topbar">
        <a href="#top" className="mark" aria-label={`${profile.first} ${profile.last}, home`}>
          pt<span>.</span>
        </a>
        <nav aria-label="Sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={current === s.id ? "location" : undefined}>
              {s.label}
            </a>
          ))}
        </nav>
        <div className="topbar-actions">
          <button className="kbd-button" onClick={() => setMenu(true)} aria-label="Open command menu">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="m10.5 10.5 3.5 3.5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <span>Search</span>
            <kbd>{isMac ? "⌘" : "Ctrl"} K</kbd>
          </button>
          <button className="icon-button theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <Sky />
          <div className="hero-copy">
            <p className="kicker">
              <span className="live-dot" /> {profile.role} · {profile.city}, {profile.country}
            </p>
            <h1 className="name">
              <span className="first">{profile.first}</span>
              <span className="last">{profile.last}</span>
            </h1>
            <p className="intro">{profile.intro}</p>
            <button className="hero-search" onClick={() => setMenu(true)}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <path d="m10.5 10.5 3.5 3.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <span>Search projects, posts and links</span>
              <kbd>{isMac ? "⌘" : "Ctrl"} K</kbd>
            </button>
            <nav className="hero-rows" aria-label="Primary">
              {heroRows.map((r) => (
                <a key={r.id} href={`#${r.id}`}>
                  <span>{r.label}</span>
                  {r.count !== undefined && <small>{r.count}</small>}
                  <DownArrow />
                </a>
              ))}
            </nav>
          </div>
          <figure className="hero-globe">
            <Globe />
            <figcaption>
              <span>
                {profile.coords.lat.toFixed(2)}°N {profile.coords.lon.toFixed(2)}°E
              </span>
              <span>{clock} IST · drag to spin</span>
            </figcaption>
          </figure>
        </section>

        <section className="stats" aria-label="Highlights">
          {stats.map((s) => (
            <div key={s.label}>
              <b>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </section>

        <section id="work" className="section">
          <header className="section-head">
            <h2>Selected work</h2>
            <p>Things I've designed, built and shipped, newest first.</p>
          </header>

          <Activity theme={theme} />

          <div className="years">
            {years.map(([year, list]) => (
              <section key={year} className="year" aria-labelledby={`year-${year}`}>
                <h3 id={`year-${year}`} className="year-num">
                  {year}
                </h3>
                {list.map((p) => (
                  <article key={p.slug} className={p.featured ? "row featured" : "row"}>
                    <div className="row-meta">
                      <span className={p.live ? "status live" : "status"}>{p.live ? "Live" : "Source"}</span>
                      <span>{p.stack[0]}</span>
                    </div>
                    <div className="row-main">
                      <h4>
                        <a href={p.live ?? p.code} target="_blank" rel="noopener">
                          {p.title}
                        </a>
                      </h4>
                      <p className="standfirst">{p.tagline}</p>
                      <p>{p.description}</p>
                      <p className="stack">{p.stack.join(" · ")}</p>
                      <div className="project-links">
                        {p.live && (
                          <a href={p.live} target="_blank" rel="noopener">
                            Live <Arrow />
                          </a>
                        )}
                        {p.code && (
                          <a href={p.code} target="_blank" rel="noopener">
                            Code <Arrow />
                          </a>
                        )}
                        {p.post && (
                          <a href={p.post} target="_blank" rel="noopener">
                            Write-up <Arrow />
                          </a>
                        )}
                      </div>
                    </div>
                    <Cover project={p} />
                  </article>
                ))}
              </section>
            ))}
          </div>

          <h3 className="sub-head">Also in the lab</h3>
          <ul className="lab">
            {lab.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener">
                  <span>{l.title}</span>
                  <small>{l.note}</small>
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="writing" className="section">
          <header className="section-head">
            <h2>Writing</h2>
            <p>
              Engineering notes on the{" "}
              <a href={profile.links.blog} target="_blank" rel="noopener">
                devlog
              </a>
              , and SEO, AI search and marketing on the{" "}
              <a href={profile.links.studioBlog} target="_blank" rel="noopener">
                Distribution Studio blog
              </a>
              .
            </p>
          </header>
          <h3 className="sub-head writing-head">Devlog</h3>
          <ol className="articles">
            {articles === null && <li className="muted">Loading posts…</li>}
            {articles?.length === 0 && (
              <li className="muted">
                Posts live on the{" "}
                <a href={profile.links.blog} target="_blank" rel="noopener">
                  devlog
                </a>
                .
              </li>
            )}
            {articles?.map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener">
                  <time dateTime={a.date}>{formatDate(a.date)}</time>
                  <span className="article-title">{a.title}</span>
                  <span className="article-desc">{a.description}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ol>
          <p className="more-link">
            <a href={profile.links.blog} target="_blank" rel="noopener">
              All posts on the devlog <Arrow />
            </a>
          </p>
          <h3 className="sub-head">Distribution Studio</h3>
          <ol className="articles">
            {studioPosts.map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener">
                  <time dateTime={a.date}>{formatDate(a.date)}</time>
                  <span className="article-title">{a.title}</span>
                  <span className="article-desc">{a.description}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ol>
          <p className="more-link">
            <a href={profile.links.studioBlog} target="_blank" rel="noopener">
              All posts on distribution.studio <Arrow />
            </a>
          </p>
        </section>

        <section id="career" className="section">
          <header className="section-head">
            <h2>Career</h2>
            <p>{profile.bio}</p>
          </header>

          <div className="career">
            <div className="timeline">
              <h3 className="sub-head">Experience</h3>
              {experience.map((e) => (
                <article key={e.org} className="role">
                  <div className="role-when">
                    {e.start} – {e.end}
                  </div>
                  <div>
                    <h4>
                      {e.role} <span>@ {e.org}</span>
                    </h4>
                    <p className="role-note">{e.note}</p>
                    <p>{e.summary}</p>
                    <ul>
                      {e.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
              <h3 className="sub-head">Education</h3>
              {education.map((e) => (
                <article key={e.org} className="role">
                  <div className="role-when">
                    {e.start} – {e.end}
                  </div>
                  <div>
                    <h4>
                      {e.role} <span>@ {e.org}</span>
                    </h4>
                    <p className="role-note">{e.note}</p>
                    <p>{e.summary}</p>
                  </div>
                </article>
              ))}
            </div>

            <aside className="skills">
              {skills.map((s) => (
                <div key={s.group}>
                  <h3 className="sub-head">{s.group}</h3>
                  <ul className="skill-list">
                    {s.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <h3 className="sub-head">Languages</h3>
                <ul className="spoken">
                  {languages.map((l) => (
                    <li key={l.name}>
                      {l.name} <span>{l.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </section>

        <section id="hobbies" className="section">
          <header className="section-head">
            <h2>Off the clock</h2>
            <p>What I do when I'm not shipping.</p>
          </header>
          <div className="hobbies">
            {hobbies.map((h) => (
              <article key={h.slug} className="row featured">
                <div className="row-meta">
                  <span className="status live">{h.title}</span>
                  <span>{h.kind}</span>
                </div>
                <div className="row-main">
                  <h4 className="with-badge">
                    {h.title}
                    {h.badge && (
                      <img
                        src={h.badge.src}
                        alt={h.badge.alt}
                        width={44}
                        height={44}
                        // If the image ever fails, drop it rather than set its alt text in heading type.
                        onError={(e) => (e.currentTarget.hidden = true)}
                      />
                    )}
                  </h4>
                  <p className="standfirst">{h.tagline}</p>
                  <p>{h.description}</p>
                  <p className="stack">{h.tags.join(" · ")}</p>
                  {h.matchday && <Matchday />}
                </div>
                <Cover project={h} />
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="contact">
          <h2>
            Have something worth building?
            <br />
            <a href={`mailto:${profile.email}`}>Let's talk.</a>
          </h2>
          <ul className="socials">
            {SOCIALS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener">
                  {s.label} <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        <span>
          © {new Date().getFullYear()} {profile.first} {profile.last}
        </span>
        <span>
          {clock} in {profile.city}
        </span>
        <a href={profile.links.source} target="_blank" rel="noopener">
          Source
        </a>
        <p className="credits">
          Map:{" "}
          <a href="https://www.naturalearthdata.com" target="_blank" rel="noopener">
            Natural Earth
          </a>
          , coastlines via{" "}
          <a href="https://github.com/BSoDium/Catalyst/tree/main/packages/geodata" target="_blank" rel="noopener">
            Catalyst geodata
          </a>{" "}
          (MIT) · Activity:{" "}
          <a href="https://github.com/BSoDium/Neon-activity-graph" target="_blank" rel="noopener">
            Neon
          </a>
        </p>
      </footer>

      <CommandMenu open={menu} onClose={() => setMenu(false)} commands={commands} />
    </>
  );
}
