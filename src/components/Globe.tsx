import { useEffect, useRef } from "react";
import landDots from "@/data/land-dots.json";
import { profile } from "@/data/profile";

const RAD = Math.PI / 180;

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

export default function Globe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // World-space vectors for every land dot.
    const n = landDots.length / 2;
    const dots = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = toVec(landDots[i * 2]!, landDots[i * 2 + 1]!);
      dots.set(v, i * 3);
    }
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
    let fg = "#f2f2f2";
    let accent = "#c6f432";
    let visible = true;
    let raf = 0;
    let last = performance.now();
    const start = last;

    const readColors = () => {
      const s = getComputedStyle(canvas);
      fg = s.getPropertyValue("--fg").trim() || fg;
      accent = s.getPropertyValue("--accent").trim() || accent;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = rect.width;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.width * dpr);
    };

    // Rotate a world vector into view space; z > 0 faces the viewer.
    const project = (x: number, y: number, z: number, cl: number, sl: number, cp: number, sp: number): V3 => {
      const a = x * cl + y * sl;
      const b = -x * sl + y * cl;
      return [b, cp * z - sp * a, sp * z + cp * a];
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
      const R = W * 0.4;
      const cx = W / 2;
      const cy = W / 2;
      const cl = Math.cos(lon0 * RAD);
      const sl = Math.sin(lon0 * RAD);
      const cp = Math.cos(lat0 * RAD);
      const sp = Math.sin(lat0 * RAD);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, W);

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

      // Limb.
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Land dots, batched by depth into a few alpha levels.
      const levels = 6;
      const paths = Array.from({ length: levels }, () => new Path2D());
      const back = new Path2D();
      const dotR = Math.max(0.9, R / 190);
      for (let i = 0; i < n; i++) {
        const [x, y, z] = project(dots[i * 3]!, dots[i * 3 + 1]!, dots[i * 3 + 2]!, cl, sl, cp, sp);
        const px = cx + x * R;
        const py = cy - y * R;
        if (z < 0) {
          back.rect(px - dotR * 0.5, py - dotR * 0.5, dotR, dotR);
          continue;
        }
        const level = Math.min(levels - 1, Math.floor(z * levels));
        const r = dotR * (0.55 + 0.45 * z);
        paths[level]!.moveTo(px + r, py);
        paths[level]!.arc(px, py, r, 0, Math.PI * 2);
      }
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.07;
      ctx.fill(back);
      for (let l = 0; l < levels; l++) {
        ctx.globalAlpha = 0.22 + (0.7 * (l + 1)) / levels;
        ctx.fill(paths[l]!);
      }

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
          if (!p.on) { pen = false; continue; }
          if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
          pen = true;
        }
        ctx.stroke();

        if (!reduced) {
          const head = ((t * 0.35 + k * 0.27) % 1.4) / 1.4 * 1.3;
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
          ctx.beginPath();
          ctx.arc(cx + ex * R, cy - ey * R, 2.2, 0, Math.PI * 2);
          ctx.fill();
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
        ctx.beginPath();
        ctx.arc(px, py, 4 + pulse * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = hz;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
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
      const k = 180 / (size * 0.8 * Math.PI) * 2;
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
      aria-label={`A dotted globe centred on ${profile.city}, with arcs to San Francisco, New York, London and Berlin. Drag to spin it.`}
    />
  );
}
