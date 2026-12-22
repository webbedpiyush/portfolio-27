import { useEffect, useRef } from "react";
import landMask from "@/data/land-mask.json";
import { borderLines, coastlineLines, type Polylines } from "@/vendor/geodata";
import { profile } from "@/data/profile";

const RAD = Math.PI / 180;
/** CSS pixels per art pixel: the planet is drawn small and scaled up without smoothing. */
const CELL = 2;
/** Tones between the page colour (0) and the ink (TONES - 1). */
const TONES = 12;
/** 4x4 ordered-dither thresholds. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// Places the work shipped to from New Delhi: customers in the US and Europe.
const DESTINATIONS = [
  { name: "San Francisco", lat: 37.77, lon: -122.42 },
  { name: "New York", lat: 40.71, lon: -74.0 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Berlin", lat: 52.52, lon: 13.4 },
];

type V3 = [number, number, number];

const toVec = (lat: number, lon: number, r = 1): V3 => [
  r * Math.cos(lat * RAD) * Math.cos(lon * RAD),
  r * Math.cos(lat * RAD) * Math.sin(lon * RAD),
  r * Math.sin(lat * RAD),
];

// Great-circle path between two points, lifted off the surface in the middle.
function arcPath(a: V3, b: V3, steps = 64): V3[] {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const lift = Math.min(0.2, 0.04 + omega * 0.08);
  const pts: V3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s2 = Math.sin(t * omega) / Math.sin(omega);
    const h = 1 + lift * Math.sin(Math.PI * t);
    pts.push([(s1 * a[0] + s2 * b[0]) * h, (s1 * a[1] + s2 * b[1]) * h, (s1 * a[2] + s2 * b[2]) * h]);
  }
  return pts;
}

/** Unit vector toward the sun right now (subsolar point; good to about a degree). */
function sunVector(date = new Date()): V3 {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 86_400_000;
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10));
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const lon = (12 - hours) * 15;
  return toVec(decl, lon);
}

function decodeMask(): { w: number; h: number; land: Uint8Array } {
  const raw = atob(landMask.bits);
  const land = new Uint8Array(landMask.w * landMask.h);
  for (let i = 0; i < land.length; i++) land[i] = (raw.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return { w: landMask.w, h: landMask.h, land };
}

/** Polylines as unit vectors, ready to rotate. */
function toVectors(lines: Polylines) {
  const n = lines.positions.length / 2;
  const xyz = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = toVec(lines.positions[i * 2 + 1]!, lines.positions[i * 2]!);
    xyz.set(v, i * 3);
  }
  return { xyz, offsets: lines.offsets };
}

function parseColor(css: string, fallback: [number, number, number]): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function Globe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mask = decodeMask();
    const coasts = toVectors(coastlineLines());
    const borders = toVectors(borderLines());

    const home = toVec(profile.coords.lat, profile.coords.lon);
    const arcs = DESTINATIONS.map((d) => ({ ...d, end: toVec(d.lat, d.lon), path: arcPath(home, toVec(d.lat, d.lon)) }));

    // View: centre longitude and tilt, in degrees.
    let lon0 = 45;
    let lat0 = 22;
    let velocity = 0;
    let dragging = false;
    let lastInteraction = -Infinity;
    let size = 0;
    let dpr = 1;
    let fg = "#f2f1ec";
    let accent = "#c6f432";
    let palette = new Uint32Array(TONES);
    let paper = false;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    const start = last;

    // The art buffer.
    const low = document.createElement("canvas");
    const lowCtx = low.getContext("2d")!;
    let L = 0;
    let image: ImageData | null = null;
    let px32 = new Uint32Array(0);

    const readColors = () => {
      const s = getComputedStyle(canvas);
      fg = s.getPropertyValue("--fg").trim() || fg;
      accent = s.getPropertyValue("--accent").trim() || accent;
      const ink = parseColor(fg, [242, 241, 236]);
      const page = parseColor(s.getPropertyValue("--bg"), [11, 11, 10]);
      paper = page[0] + page[1] + page[2] > 384;
      palette = new Uint32Array(TONES);
      for (let i = 0; i < TONES; i++) {
        const t = i / (TONES - 1);
        const r = Math.round(page[0] + (ink[0] - page[0]) * t);
        const g = Math.round(page[1] + (ink[1] - page[1]) * t);
        const b = Math.round(page[2] + (ink[2] - page[2]) * t);
        palette[i] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = rect.width;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.width * dpr);
      L = Math.max(1, Math.ceil(rect.width / CELL));
      low.width = L;
      low.height = L;
      image = lowCtx.createImageData(L, L);
      px32 = new Uint32Array(image.data.buffer);
    };

    // Rotate a world vector into view space; z > 0 faces the viewer.
    const project = (x: number, y: number, z: number, cl: number, sl: number, cp: number, sp: number): V3 => {
      const a = x * cl + y * sl;
      const b = -x * sl + y * cl;
      return [b, cp * z - sp * a, sp * z + cp * a];
    };

    /** A tone between two palette levels, dithered at (x, y). */
    const dither = (x: number, y: number, level: number) => {
      const lo = Math.floor(level);
      const pick = level - lo > BAYER[(x & 3) + ((y & 3) << 2)]! ? lo + 1 : lo;
      return palette[Math.max(0, Math.min(TONES - 1, pick))]!;
    };

    const paintPlanet = (cl: number, sl: number, cp: number, sp: number) => {
      px32.fill(0);
      const [sx, sy, sz] = sunVector();
      const R = L * 0.4;
      const c = L / 2;
      const y0 = Math.max(0, Math.floor(c - R));
      const y1 = Math.min(L - 1, Math.ceil(c + R));
      const edge = (1 - 1.6 / R) ** 2;
      for (let py = y0; py <= y1; py++) {
        const ny = -(py + 0.5 - c) / R;
        const half = Math.sqrt(Math.max(0, 1 - ny * ny));
        const x0 = Math.max(0, Math.floor(c - half * R));
        const x1 = Math.min(L - 1, Math.ceil(c + half * R));
        for (let px = x0; px <= x1; px++) {
          const nx = (px + 0.5 - c) / R;
          const d2 = nx * nx + ny * ny;
          if (d2 > 1) continue;
          const i = py * L + px;
          if (d2 > edge) {
            px32[i] = palette[2]!;
            continue;
          }
          const nz = Math.sqrt(1 - d2);
          // View space back to the world.
          const z = cp * ny + sp * nz;
          const a = cp * nz - sp * ny;
          const wx = a * cl - nx * sl;
          const wy = a * sl + nx * cl;
          const lat = Math.asin(Math.max(-1, Math.min(1, z)));
          const lon = Math.atan2(wy, wx);
          const mx = Math.min(mask.w - 1, Math.floor((lon / Math.PI + 1) * 0.5 * mask.w));
          const my = Math.min(mask.h - 1, Math.floor((0.5 - lat / Math.PI) * mask.h));
          // Daylight: 0 on the night side, 1 in full sun, with a soft terminator.
          const sun = wx * sx + wy * sy + z * sz;
          const day = Math.max(0, Math.min(1, (sun + 0.12) / 0.3));
          const isLand = mask.land[my * mask.w + mx];
          if (paper) {
            // On paper the tones are ink: the night side and the limb take more of it, the sunlit side less.
            const night = 1 - day;
            const shade = 1 - nz;
            px32[i] = isLand
              ? dither(px, py, 1.5 + 1.4 * night + 1.2 * shade)
              : dither(px, py, 0.15 + 0.9 * night + 0.8 * shade);
          } else if (isLand) {
            px32[i] = dither(px, py, (0.7 + 0.8 * day) * (0.6 + 1.9 * nz) + 0.1);
          } else {
            // The disc is opaque, so nothing behind the planet shows through its sea.
            px32[i] = dither(px, py, (0.25 + 0.45 * day) * nz);
          }
        }
      }
      strokeLines(coasts, palette[6]!, 1, R, c, cl, sl, cp, sp);
      strokeLines(borders, palette[3]!, 2, R, c, cl, sl, cp, sp);
      lowCtx.putImageData(image!, 0, 0);
    };

    /** Draws polylines on the near side of the planet, one art pixel wide; every `step`-th pixel for a dotted line. */
    const strokeLines = (
      lines: { xyz: Float32Array; offsets: Uint32Array },
      color: number,
      step: number,
      R: number,
      c: number,
      cl: number,
      sl: number,
      cp: number,
      sp: number,
    ) => {
      const { xyz, offsets } = lines;
      for (let k = 0; k + 1 < offsets.length; k++) {
        let prevX = 0;
        let prevY = 0;
        let prevOn = false;
        for (let i = offsets[k]!; i < offsets[k + 1]!; i++) {
          const [X, Y, Z] = project(xyz[i * 3]!, xyz[i * 3 + 1]!, xyz[i * 3 + 2]!, cl, sl, cp, sp);
          const x = Math.round(c + X * R - 0.5);
          const y = Math.round(c - Y * R - 0.5);
          const on = Z > 0.02;
          if (on && prevOn) line(prevX, prevY, x, y, color, step);
          prevX = x;
          prevY = y;
          prevOn = on;
        }
      }
    };

    /** Bresenham line into the art buffer. */
    const line = (x0: number, y0: number, x1: number, y1: number, color: number, step: number) => {
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (let n = 0; n < 4096; n++) {
        if (x0 >= 0 && y0 >= 0 && x0 < L && y0 < L && (step === 1 || ((x0 + y0) & 1) === 0)) px32[y0 * L + x0] = color;
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!dragging) {
        const idle = now - lastInteraction > 2500;
        if (Math.abs(velocity) > 0.01) {
          lon0 -= velocity * dt;
          velocity *= Math.pow(0.04, dt);
        } else if (idle && !reduced) {
          lon0 -= 4 * dt;
        }
      }

      const W = size;
      const R = L * 0.4 * CELL;
      const cx = (L / 2) * CELL;
      const cy = (L / 2) * CELL;
      const cl = Math.cos(lon0 * RAD);
      const sl = Math.sin(lon0 * RAD);
      const cp = Math.cos(lat0 * RAD);
      const sp = Math.sin(lat0 * RAD);

      paintPlanet(cl, sl, cp, sp);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, W);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(low, 0, 0, L * CELL, L * CELL);

      // Dial: an outer ring of ticks, every 5 degrees, longer every 30.
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = 0; d < 360; d += 5) {
        const a = (d - lon0) * RAD;
        const r1 = R * 1.12;
        const r2 = R * (d % 30 === 0 ? 1.17 : 1.14);
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      }
      ctx.stroke();

      // Arcs from home, each with a travelling pulse.
      const t = (now - start) / 1000;
      ctx.lineCap = "round";
      arcs.forEach((arc, k) => {
        const pts = arc.path.map(([x, y, z]) => {
          const [X, Y, Z] = project(x, y, z, cl, sl, cp, sp);
          return { x: cx + X * R, y: cy - Y * R, on: Z > 0 || X * X + Y * Y > 1 };
        });
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        let pen = false;
        for (const p of pts) {
          if (!p.on) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
          pen = true;
        }
        ctx.stroke();

        if (!reduced) {
          const head = (((t * 0.35 + k * 0.27) % 1.4) / 1.4) * 1.3;
          const tail = head - 0.3;
          ctx.lineWidth = 2;
          for (let i = 1; i < pts.length; i++) {
            const u = i / (pts.length - 1);
            if (u < tail || u > head) continue;
            const a = pts[i - 1]!;
            const b = pts[i]!;
            if (!a.on || !b.on) continue;
            ctx.globalAlpha = Math.max(0, (u - tail) / 0.3);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        const [ex, ey, ez] = project(...arc.end, cl, sl, cp, sp);
        if (ez > 0) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = accent;
          ctx.fillRect(Math.round(cx + ex * R) - 2, Math.round(cy - ey * R) - 2, 4, 4);
        }
      });

      // Home pin with a pulse.
      const [hx, hy, hz] = project(...home, cl, sl, cp, sp);
      if (hz > 0) {
        const px = cx + hx * R;
        const py = cy - hy * R;
        const pulse = reduced ? 0.5 : (t % 2) / 2;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = (1 - pulse) * hz;
        const s = 4 + pulse * 18;
        ctx.strokeRect(px - s, py - s, s * 2, s * 2);
        ctx.globalAlpha = hz;
        ctx.fillStyle = accent;
        ctx.fillRect(px - 3, py - 3, 6, 6);
        ctx.font = `500 ${Math.max(10, W / 48)}px "Geist Mono Variable", ui-monospace, monospace`;
        ctx.fillStyle = fg;
        ctx.fillText(profile.city.toUpperCase(), px + 10, py - 8);
      }

      ctx.globalAlpha = 1;
      if (visible) raf = requestAnimationFrame(draw);
    };

    // Dragging.
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      velocity = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const k = (180 / (size * 0.8 * Math.PI)) * 2;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const now = performance.now();
      lon0 -= dx * k;
      lat0 = Math.max(-70, Math.min(70, lat0 + dy * k));
      velocity = (dx * k) / Math.max(0.008, (now - lastT) / 1000);
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;
      lastInteraction = now;
    };
    const onUp = () => {
      dragging = false;
      lastInteraction = performance.now();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = !!entry?.isIntersecting && !document.hidden;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(canvas);
    const mo = new MutationObserver(readColors);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", readColors);

    resize();
    readColors();
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      visible = false;
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", readColors);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="globe"
      role="img"
      aria-label={`A pixel globe centred on ${profile.city}, with arcs to San Francisco, New York, London and Berlin. Drag to spin it.`}
    />
  );
}
