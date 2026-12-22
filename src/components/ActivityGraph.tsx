// Loaded on demand: the graph pulls in three.js, which the rest of the page doesn't need.
import { useMemo } from "react";
import { ActivityGraphView } from "neon-activity-graph/react";
import type { Day } from "@/lib/github";

export default function ActivityGraph({ days, theme }: { days: Day[]; theme: "light" | "dark" }) {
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
      sound={false}
      overlay
      colors={{ top: { dark: ["#2c3d0b", "#d8ff5c"], light: ["#cfe79a", "#3f6a00"] } }}
      background={() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()}
      label="GitHub contributions over the last year, one column a day. Use the arrow keys to move between days."
      className="activity-graph"
    />
  );
}
