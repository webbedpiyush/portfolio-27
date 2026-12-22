// Loaded on demand: the graph pulls in three.js, which the rest of the page doesn't need.
import { useEffect, useMemo, useState } from "react";
import { ActivityGraphView } from "neon-activity-graph/react";
import type { Day } from "@/lib/github";

export default function ActivityGraph({ days, theme }: { days: Day[]; theme: "light" | "dark" }) {
  // One long strip on wide screens; four staggered strips in a taller box on phones.
  const [narrow, setNarrow] = useState(() => matchMedia("(max-width: 640px)").matches);
  useEffect(() => {
    const mq = matchMedia("(max-width: 640px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const data = useMemo(
    () => ({
      top: { label: "GitHub contributions", unit: "contributions", days },
      bottom: { days: [] },
    }),
    [days],
  );
  return (
    <ActivityGraphView
      data={data}
      theme={theme}
      strips={narrow ? 4 : 1}
      aspect={narrow ? 0.8 : 3.97}
      sound={false}
      overlay
      colors={{ top: { dark: ["#2c3d0b", "#d8ff5c"], light: ["#cfe79a", "#3f6a00"] } }}
      background={() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()}
      label="GitHub contributions over the last year, one column a day. Use the arrow keys to move between days."
      className={narrow ? "activity-graph stacked" : "activity-graph"}
    />
  );
}
