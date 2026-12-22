// Shared by the Worker (production) and the Vite dev server: reads the public
// contribution calendar on a GitHub profile (no token needed) into daily counts.
export const GITHUB_USER = "webbedpiyush";
export const CALENDAR_URL = `https://github.com/users/${GITHUB_USER}/contributions`;

export interface Day {
  date: string;
  value: number;
}

export const USER_URL = `https://api.github.com/users/${GITHUB_USER}`;

export interface Profile {
  repos: number;
  since: number;
}

/** Used when GitHub's unauthenticated API is rate-limited (checked 2026-12-22). */
export const PROFILE_FALLBACK: Profile = { repos: 70, since: 2023 };

/** Public repository count and the year the account was made, from GitHub's REST API. */
export function parseUser(json: { public_repos?: number; created_at?: string }): Profile {
  if (typeof json.public_repos !== "number" || !json.created_at) return PROFILE_FALLBACK;
  return { repos: json.public_repos, since: new Date(json.created_at).getUTCFullYear() };
}

export interface Activity {
  profile?: Profile | null;
  days: Day[];
  total: number;
  longestStreak: number;
  activeShare: number;
  busiest: Day | null;
}

export function parseCalendar(html: string): Activity {
  // Each cell: <td data-date="2026-01-04" id="contribution-day-component-0-2" ...>
  const dates = new Map<string, string>();
  for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*?id="(contribution-day-component-[\d-]+)"/g)) {
    dates.set(m[2]!, m[1]!);
  }
  // Each count: <tool-tip ... for="contribution-day-component-0-2" ...>2 contributions on January 4th.</tool-tip>
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*?for="(contribution-day-component-[\d-]+)"[^>]*>([^<]*)</g)) {
    const n = m[2]!.match(/^(\d[\d,]*) contribution/);
    counts.set(m[1]!, n ? Number(n[1]!.replace(/,/g, "")) : 0);
  }

  const days = [...dates]
    .map(([id, date]) => ({ date, value: counts.get(id) ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));

  let longestStreak = 0;
  let run = 0;
  let active = 0;
  let busiest: Day | null = null;
  for (const d of days) {
    if (d.value > 0) {
      active++;
      run++;
      longestStreak = Math.max(longestStreak, run);
      if (!busiest || d.value > busiest.value) busiest = d;
    } else {
      run = 0;
    }
  }

  return {
    days,
    total: days.reduce((sum, d) => sum + d.value, 0),
    longestStreak,
    activeShare: days.length ? active / days.length : 0,
    busiest,
  };
}
