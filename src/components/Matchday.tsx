import { useEffect, useState } from "react";
import type { Fixture, Matchday as Day } from "@/lib/madrid";

const HOUR = 3600_000;

// How soon to ask again: every minute in a match, every two near kick-off, otherwise every half hour.
function pollAfter(day: Day | null) {
  if (day?.live) return 60_000;
  if (day?.next && Date.parse(day.next.utcDate) - Date.now() < 3 * HOUR) return 120_000;
  return 30 * 60_000;
}

const kickoff = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
});
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function fromNow(iso: string) {
  const ms = Date.parse(iso) - Date.now();
  const hours = ms / HOUR;
  if (Math.abs(hours) < 1) return relative.format(Math.round(ms / 60_000), "minute");
  if (Math.abs(hours) < 24) return relative.format(Math.round(hours), "hour");
  return relative.format(Math.round(hours / 24), "day");
}

function result(f: Fixture) {
  const [h, a] = f.score;
  if (h === null || a === null) return "";
  const [us, them] = f.madridHome ? [h, a] : [a, h];
  return us > them ? "Win" : us < them ? "Loss" : "Draw";
}

// A club crest beside its name; the name carries the meaning, so the image is decorative.
function Crest({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <img className="crest" src={src} alt="" width={28} height={28} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

function Board({ f, label, right, foot }: { f: Fixture; label: string; right: string; foot?: string }) {
  const playing = f.state === "live" || f.state === "half-time";
  const scored = f.score[0] !== null && f.score[1] !== null;
  return (
    <div className="matchday" data-state={f.state}>
      <div className="md-row">
        <span>
          {playing && <span className="live-dot" />} {label}
          {f.competition && ` · ${f.competition}`}
        </span>
        <span>{right}</span>
      </div>
      <div className="md-teams">
        <span data-us={f.madridHome}>
          <Crest src={f.homeCrest} />
          <span className="md-name">{f.home}</span>
        </span>
        <b>{scored ? `${f.score[0]} – ${f.score[1]}` : "vs"}</b>
        <span data-us={!f.madridHome}>
          <span className="md-name">{f.away}</span>
          <Crest src={f.awayCrest} />
        </span>
      </div>
      {foot && <div className="md-row md-foot">{foot}</div>}
    </div>
  );
}

// Real Madrid's live score, last result or next match, from /api/madrid. Hidden if the API is down.
export default function Matchday() {
  const [day, setDay] = useState<Day | null>(null);
  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const load = () =>
      fetch("/api/madrid")
        .then((r) => (r.ok ? (r.json() as Promise<Day | null>) : null))
        .catch(() => null)
        .then((d) => {
          if (stopped) return;
          setDay(d);
          timer = window.setTimeout(load, pollAfter(d));
        });
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  if (!day) return null;
  const { live, next, last } = day;
  const upNext = next ? `Next: ${next.madridHome ? `vs ${next.away}` : `at ${next.home}`} · ${kickoff.format(new Date(next.utcDate))}` : undefined;

  if (live) {
    const clock = live.state === "half-time" ? "Half time" : live.minute ? `${live.minute}'` : "In play";
    return <Board f={live} label="Live" right={clock} foot={live.madridHome ? "At the Bernabéu" : `Away at ${live.home}`} />;
  }
  // A result stays up for a day after the final whistle, then the next match takes over.
  if (last && (!next || Date.now() - Date.parse(last.utcDate) < 26 * HOUR)) {
    return <Board f={last} label="Full time" right={fromNow(last.utcDate)} foot={[result(last), upNext].filter(Boolean).join(" · ")} />;
  }
  if (next) {
    return (
      <Board
        f={next}
        label="Next match"
        right={fromNow(next.utcDate)}
        foot={`${kickoff.format(new Date(next.utcDate))} · ${next.madridHome ? "Bernabéu" : "Away"}`}
      />
    );
  }
  return null;
}
