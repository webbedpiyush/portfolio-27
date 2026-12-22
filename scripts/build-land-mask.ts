// Rasterises land onto an equirectangular grid (0.5 degree cells) and writes it
// to src/data/land-mask.json as base64 bits, row by row from 90N, column by
// column from 180W. Coastline data: Natural Earth 1:110m via world-atlas (public domain).
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import land from "world-atlas/land-110m.json" with { type: "json" };
import { writeFileSync } from "node:fs";

const topo = land as unknown as Topology<{ land: GeometryCollection }>;
const shape = feature(topo, topo.objects.land);

const W = 720;
const H = 360;
const bits = new Uint8Array((W * H) / 8);
let count = 0;
for (let y = 0; y < H; y++) {
  const lat = 90 - (y + 0.5) * (180 / H);
  for (let x = 0; x < W; x++) {
    const lon = -180 + (x + 0.5) * (360 / W);
    if (geoContains(shape, [lon, lat])) {
      const i = y * W + x;
      bits[i >> 3]! |= 1 << (i & 7);
      count++;
    }
  }
}

writeFileSync(
  new URL("../src/data/land-mask.json", import.meta.url),
  JSON.stringify({ w: W, h: H, bits: Buffer.from(bits).toString("base64") }),
);
console.log(`land mask ${W}x${H}, ${count} land cells`);
