import { lazy, Suspense, useEffect, useState } from "react";
import type { Activity as ActivityData } from "@/lib/github";
import { GITHUB_USER } from "@/lib/github";

const ActivityGraph = lazy(() => import("./ActivityGraph"));

const fmt = new Intl.NumberFormat("en-US");

export default function Activity({ theme }: { theme: "light" | "dark" }) {
  const [data, setData] = useState<ActivityData | null>(null);

  useEffect(() => {
    fetch("/api/activity")
      .then((r) => (r.ok ? (r.json() as Promise<ActivityData>) : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data?.days.length) return null;

  const stats = [
    { value: fmt.format(data.total), label: "Contributions", accent: true },
    { value: String(data.profile?.repos ?? "–"), label: "Public repos" },
    { value: String(data.profile?.since ?? "–"), label: "Since" },
    { value: String(data.longestStreak), unit: "days", label: "Longest streak" },
    { value: String(Math.round(data.activeShare * 100)), unit: "%", label: "Days active" },
  ];

  return (
    <div className="activity">
      <dl className="activity-stats">
        {stats.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd className={s.accent ? "accent" : undefined}>
              {s.value}
              {s.unit && <small>{s.unit}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="activity-figure">
        <Suspense fallback={<div className="activity-graph" />}>
          <ActivityGraph days={data.days} theme={theme} />
        </Suspense>
        <p className="activity-caption">
          <span className="meta">Last 12 months</span>
          <a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noopener">
            GitHub contributions
          </a>
          , one column a day.
        </p>
      </div>
    </div>
  );
}
