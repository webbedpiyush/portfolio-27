// Samples land points on an even grid over the sphere and writes them to
// src/data/land-dots.json as a flat [lat, lon, lat, lon, ...] array.
// Coastline data: Natural Earth 1:110m via the world-atlas package (public domain).
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import land from "world-atlas/land-110m.json" with { type: "json" };
import { writeFileSync } from "node:fs";

const topo = land as unknown as Topology<{ land: GeometryCollection }>;
const shape = feature(topo, topo.objects.land);

const STEP = 1.6; // degrees between rows; columns shrink with latitude so dots stay evenly spaced
const out: number[] = [];

for (let lat = -58; lat <= 82; lat += STEP) {
  const ring = Math.max(1, Math.round((360 / STEP) * Math.cos((lat * Math.PI) / 180)));
  for (let i = 0; i < ring; i++) {
    const lon = -180 + (i * 360) / ring;
    if (geoContains(shape, [lon, lat])) out.push(+lat.toFixed(2), +lon.toFixed(2));
  }
}

writeFileSync(new URL("../src/data/land-dots.json", import.meta.url), JSON.stringify(out));
console.log(`wrote ${out.length / 2} land dots`);
