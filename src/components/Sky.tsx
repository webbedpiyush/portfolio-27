import { useEffect, useRef } from "react";

/** CSS pixels per art pixel, the same grain as the globe. */
const CELL = 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// Small seeded PRNG (mulberry32), so the sky is the same on every visit.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise on a lattice, for the band's mottling.
function noise2(seed: number) {
  const r = rng(seed);
  const N = 64;
  const grid = Float32Array.from({ length: N * N }, () => r());
  const at = (x: number, y: number) => grid[(((y % N) + N) % N) * N + (((x % N) + N) % N)]!;
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = fade(x - xi);
    const v = fade(y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return a + (b - a) * v;
  };
}

function parseColor(css: string, fallback: [number, number, number]): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A still, dithered night sky: three tiers of stars and a faint galactic band. Decorative. */
export default function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const paint = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.ceil(rect.width / CELL));
      const h = Math.max(1, Math.ceil(rect.height / CELL));
      canvas.width = w;
      canvas.height = h;

      const s = getComputedStyle(canvas);
      const ink = parseColor(s.getPropertyValue("--fg"), [242, 241, 236]);
      const page = parseColor(s.getPropertyValue("--bg"), [11, 11, 10]);
      // Three tones a little above the page: the sky never outshines the planet.
      // On a light page a glowing band reads as smoke, so there the sky is only faint specks.
      const light = page[0] + page[1] + page[2] > 384;
      const tone = (k: number) => {
        const t = [0, 0.07, 0.14, 0.24][k]! * (light ? 0.5 : 1);
        return [page[0] + (ink[0] - page[0]) * t, page[1] + (ink[1] - page[1]) * t, page[2] + (ink[2] - page[2]) * t];
      };
      const tones = [tone(0), tone(1), tone(2), tone(3)];

      const img = ctx.createImageData(w, h);
      const d = img.data;
      const put = (x: number, y: number, k: number) => {
        if (k <= 0) return;
        const i = (y * w + x) * 4;
        const c = tones[Math.min(3, k)]!;
        d[i] = c[0]!;
        d[i + 1] = c[1]!;
        d[i + 2] = c[2]!;
        d[i + 3] = 255;
      };

      // The band: a soft diagonal stripe, mottled, quantised with the ordered dither.
      const n = noise2(0x5eed);
      const angle = -0.42;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      for (let y = 0; y < h && !light; y++) {
        for (let x = 0; x < w; x++) {
          const u = (x - w * 0.62) * ca + (y - h * 0.45) * sa;
          const v = -(x - w * 0.62) * sa + (y - h * 0.45) * ca;
          const across = v / (h * 0.16);
          let b = Math.exp(-across * across) * (0.55 + 0.45 * Math.exp(-((u / (w * 0.5)) ** 2)));
          b *= 0.45 + 0.75 * n(x / 18, y / 18) * n(x / 7 + 40, y / 7);
          const level = b * 1.6;
          const lo = Math.floor(level);
          put(x, y, level - lo > BAYER[(x & 3) + ((y & 3) << 2)]! ? lo + 1 : lo);
        }
      }

      // Stars: more of them along the band, three brightness tiers (60 / 28 / 12 %).
      const r = rng(0x5ca1ab1e);
      const count = Math.round((w * h) / 260);
      for (let i = 0; i < count; i++) {
        const x = Math.floor(r() * w);
        const y = Math.floor(r() * h);
        const tier = r();
        put(x, y, tier < 0.6 ? 1 : tier < 0.88 ? 2 : 3);
      }
      ctx.putImageData(img, 0, 0);
    };

    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    const mo = new MutationObserver(paint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", paint);
    return () => {
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", paint);
    };
  }, []);

  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
