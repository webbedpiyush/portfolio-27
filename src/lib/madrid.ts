// Real Madrid's fixtures from football-data.org, boiled down to what the football card shows.
// Shared by the Worker (production) and the Vite dev server.
export const TEAM_ID = 86; // Real Madrid on football-data.org
const API = "https://api.football-data.org/v4";

export interface Fixture {
  utcDate: string;
  state: "live" | "half-time" | "scheduled" | "finished";
  minute: number | null;
  competition: string;
  home: string;
  away: string;
  score: [number | null, number | null];
  madridHome: boolean;
  homeCrest: string | null;
  awayCrest: string | null;
}

export interface Matchday {
  live: Fixture | null;
  next: Fixture | null;
  last: Fixture | null;
}

interface ApiTeam {
  id?: number;
  name?: string;
  shortName?: string;
  crest?: string;
}
interface ApiMatch {
  utcDate: string;
  status: string;
  minute?: number | string | null;
  competition?: { name?: string; code?: string };
  homeTeam?: ApiTeam;
  awayTeam?: ApiTeam;
  score?: { fullTime?: { home?: number | null; away?: number | null } };
}

const COMPETITIONS: Record<string, string> = {
  PD: "LaLiga",
  CL: "Champions League",
  CDR: "Copa del Rey",
  SSC: "Supercopa",
  CWC: "Club World Cup",
};

const LIVE = new Set(["IN_PLAY", "LIVE", "EXTRA_TIME", "PENALTY_SHOOTOUT"]);
const UPCOMING = new Set(["SCHEDULED", "TIMED"]);
const DONE = new Set(["FINISHED", "AWARDED"]);

// Football seasons start in summer: from July the season is named by this year, before it by last year's.
export function matchesUrl(now = new Date()) {
  const season = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${API}/teams/${TEAM_ID}/matches?season=${season}`;
}

const team = (t?: ApiTeam) => t?.shortName || t?.name || "TBD";
// Real Madrid's crest is served from the site itself; other clubs' come from football-data.org's crest host,
// as PNGs: their SVGs carry a faint background square that shows on a dark page, the PNGs are transparent.
export const MADRID_CREST = "/media/real-madrid.svg";
const CREST_HOST = "https://crests.football-data.org/";
const crest = (t?: ApiTeam) => {
  if (t?.id === TEAM_ID) return MADRID_CREST;
  if (t?.id) return `${CREST_HOST}${t.id}.png`;
  return t?.crest?.startsWith(CREST_HOST) ? t.crest : null;
};

function fixture(m: ApiMatch, state: Fixture["state"]): Fixture {
  const minute = Number(m.minute);
  return {
    utcDate: m.utcDate,
    state,
    minute: Number.isFinite(minute) && minute > 0 ? minute : null,
    competition: COMPETITIONS[m.competition?.code ?? ""] ?? m.competition?.name ?? "",
    home: team(m.homeTeam),
    away: team(m.awayTeam),
    score: [m.score?.fullTime?.home ?? null, m.score?.fullTime?.away ?? null],
    madridHome: m.homeTeam?.id === TEAM_ID,
    homeCrest: crest(m.homeTeam),
    awayCrest: crest(m.awayTeam),
  };
}

export function parseMatches(json: { matches?: ApiMatch[] }, now = Date.now()): Matchday {
  const matches = [...(json.matches ?? [])].sort((a, b) => a.utcDate.localeCompare(b.utcDate));
  const live = matches.find((m) => LIVE.has(m.status) || m.status === "PAUSED");
  const next = matches.find((m) => UPCOMING.has(m.status) && Date.parse(m.utcDate) > now - 3 * 3600_000 && m !== live);
  const last = matches.filter((m) => DONE.has(m.status)).at(-1);
  return {
    live: live ? fixture(live, live.status === "PAUSED" ? "half-time" : "live") : null,
    next: next ? fixture(next, "scheduled") : null,
    last: last ? fixture(last, "finished") : null,
  };
}

// How long an answer stays fresh: a minute during a match, two around kick-off, half an hour otherwise.
export function freshFor(day: Matchday, now = Date.now()) {
  if (day.live) return 60;
  if (day.next && Date.parse(day.next.utcDate) - now < 2 * 3600_000) return 120;
  return 1800;
}
