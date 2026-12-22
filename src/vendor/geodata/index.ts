// Coastline and border polylines from @catalyst/geodata
// (https://github.com/BSoDium/Catalyst/tree/main/packages/geodata), MIT licensed:
// see ./LICENSE. Derived from Natural Earth (public domain).
// The decoder below is adapted from that package's src/format.ts.
import coastlines from "./coastlines-110m.json";
import borders from "./borders-50m.json";

interface EncodedPolylines {
  v: 1;
  q: number;
  lengths: number[];
  deltas: number[];
}

/** Lines of [lon, lat] degrees, flattened: positions[2i], positions[2i+1]; line k spans offsets[k]..offsets[k+1]. */
export interface Polylines {
  positions: Float32Array;
  offsets: Uint32Array;
}

function decode(enc: EncodedPolylines): Polylines {
  const total = enc.lengths.reduce((a, b) => a + b, 0);
  const positions = new Float32Array(total * 2);
  const offsets = new Uint32Array(enc.lengths.length + 1);
  let di = 0;
  let vi = 0;
  enc.lengths.forEach((n, li) => {
    offsets[li] = vi;
    let x = 0;
    let y = 0;
    for (let k = 0; k < n; k++) {
      x += enc.deltas[di++]!;
      y += enc.deltas[di++]!;
      positions[vi * 2] = x / enc.q;
      positions[vi * 2 + 1] = y / enc.q;
      vi++;
    }
  });
  offsets[enc.lengths.length] = vi;
  return { positions, offsets };
}

export const coastlineLines = (): Polylines => decode(coastlines as EncodedPolylines);
export const borderLines = (): Polylines => decode(borders as EncodedPolylines);
