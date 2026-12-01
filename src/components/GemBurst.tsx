import { useEffect, useRef } from "react";
import { calm } from "./bits";

/**
 * A burst of glitter that gathers into a large emerald-cut stone, which then
 * keeps catching the light. Drawn live on a canvas, so it is sharp on any
 * phone and replays each time the page arrives.
 *
 * hue: 152 is emerald. 348 gives a ruby.
 */
export function GemBurst({ active, hue = 152 }: { active: boolean; hue?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = calm();
    let W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;
    let tilt = 0, tiltTo = 0; // light pushed around by a finger or the mouse

    /* ---- The stone takes the shape of the page, so it fills a phone held either way ---- */
    // Crown steps down to the table, then the pavilion steps seen through it.
    // Each is a fraction of half the page's short side.
    const insets = [0, 0.1, 0.22, 0.36, 0.52, 0.66, 0.8];
    const TABLE = 3; // insets[3] is the table edge
    let rings: number[][][] = insets.map(() => []);
    let S = 1; // half the page's long side: how far the burst has to travel
    const build = () => {
      const u = Math.min(W, H) / 2, hw = (W / 2) * 0.985, hh = (H / 2) * 0.985;
      S = Math.hypot(W, H) / 2;
      rings = insets.map((f) => {
        const d = f * u, w = hw - d, h = hh - d, c = Math.max(0, 0.34 * u - d * 0.586);
        return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
      });
    };
    const dirs = [[0, -1], [0.707, -0.707], [1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707], [-1, 0], [-0.707, -0.707]];
    const facets: { k: number; i: number; a: number; f: number }[] = [];
    for (let k = 0; k < insets.length - 1; k++)
      for (let i = 0; i < 8; i++) facets.push({ k, i, a: Math.random() * 6.28, f: 0.5 + Math.random() * 1.3 });

    /* ---- Glitter ---- */
    const N = 760;
    const bits = Array.from({ length: N }, () => {
      const f = facets[(Math.random() * facets.length) | 0];
      const ang = Math.random() * 6.283;
      return {
        k: Math.random() < 0.5 ? f.k : f.k + 1, i: f.i, m: Math.random(), // the edge it lands on
        dx: Math.cos(ang), dy: Math.sin(ang),
        far: 0.12 + Math.pow(Math.random(), 1.3) * 1.05,                  // thrown as far as the corners
        size: 0.7 + Math.pow(Math.random(), 3) * 3.6,
        delay: Math.random() * 0.9,
        tw: 8 + Math.random() * 26, ph: Math.random() * 6.28,
        white: Math.random() < 0.35,
      };
    });
    const sparks: { k: number; i: number; born: number; life: number; size: number }[] = [];
    let nextSpark = 0;

    // Soft dot sprites, drawn once.
    const sprite = (inner: string, outer: string) => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, inner); gr.addColorStop(0.25, outer); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return c;
    };
    const dotWhite = sprite("rgba(255,255,255,1)", "rgba(255,255,255,.35)");
    const dotHue = sprite("rgba(255,255,255,1)", `hsla(${hue},90%,62%,.45)`);

    const smooth = (a: number, b: number, x: number) => {
      const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      build();
    }

    function star(x: number, y: number, size: number, alpha: number) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(dotWhite, x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      const w = size * 0.07;
      ctx.moveTo(x, y - size); ctx.quadraticCurveTo(x + w, y - w, x + size, y);
      ctx.quadraticCurveTo(x + w, y + w, x, y + size); ctx.quadraticCurveTo(x - w, y + w, x - size, y);
      ctx.quadraticCurveTo(x - w, y - w, x, y - size);
      ctx.fill();
    }

    function draw(t: number) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cx = W / 2, cy = H / 2;

      // Behind the stone: deep, lit green. Never black.
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      const night = ctx.createRadialGradient(cx, cy, 0, cx, cy, S);
      const breathe = 2 * Math.sin(t * 0.6);
      night.addColorStop(0, `hsl(${hue},80%,${26 + breathe}%)`);
      night.addColorStop(0.6, `hsl(${hue},85%,${19 + breathe}%)`);
      night.addColorStop(1, `hsl(${hue + 6},85%,${14 + breathe}%)`);
      ctx.fillStyle = night; ctx.fillRect(0, 0, W, H);

      const form = smooth(1.0, 2.7, t);            // the stone arriving
      const heat = 1 - smooth(1.5, 4.2, t);        // extra fire that cools off
      const zoom = 1.22 - 0.22 * smooth(0.9, 3.8, t);
      tilt += (tiltTo - tilt) * 0.06;
      const la = t * 0.42 + tilt;                  // the light circles slowly
      const L = [Math.cos(la) * 0.62, Math.sin(la) * 0.62, 0.48];

      // Halo.
      ctx.globalCompositeOperation = "lighter";
      const haloA = 0.25 + 0.5 * heat * smooth(0.05, 0.5, t);
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 1.1);
      halo.addColorStop(0, `hsla(${hue},85%,48%,${haloA})`);
      halo.addColorStop(0.5, `hsla(${hue},85%,35%,${haloA * 0.35})`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      // The stone.
      if (form > 0) {
        ctx.globalCompositeOperation = "source-over";
        const X = (p: number[]) => cx + p[0] * zoom, Y = (p: number[]) => cy + p[1] * zoom;
        for (const f of facets) {
          const a = rings[f.k], b = rings[f.k + 1], j = (f.i + 1) % 8;
          const d = dirs[f.i];
          const crown = f.k < TABLE;
          // Crown facets lean outward and catch the light head on; pavilion
          // facets mirror it back from the far side, which is what makes an
          // emerald cut flash in bands.
          const lean = crown ? [0.86, 0.68, 0.5][f.k] : 0.75;
          const side = crown ? 1 : (f.k % 2 ? 1 : -1);
          const dot = (d[0] * L[0] + d[1] * L[1]) * lean * side + L[2] * Math.sqrt(1 - lean * lean);
          let lum = 19 + 66 * Math.pow(Math.max(0, dot), 2.2);
          lum += 5 * Math.sin(t * f.f + f.a);
          if (!crown) lum = lum * 0.85 + 7;
          lum = Math.min(92, lum + heat * 26 * (0.5 + 0.5 * Math.sin(t * 9 * f.f + f.a)));
          const sat = lum > 66 ? 70 : 88;

          const mx0 = (X(a[f.i]) + X(a[j])) / 2, my0 = (Y(a[f.i]) + Y(a[j])) / 2;
          const mx1 = (X(b[f.i]) + X(b[j])) / 2, my1 = (Y(b[f.i]) + Y(b[j])) / 2;
          const g = ctx.createLinearGradient(mx0, my0, mx1, my1);
          g.addColorStop(0, `hsl(${hue},${sat}%,${lum}%)`);
          g.addColorStop(0.5, `hsl(${hue + 4},${sat}%,${lum * 0.82}%)`);
          g.addColorStop(1, `hsl(${hue + 9},${Math.min(100, sat + 8)}%,${lum * 0.68}%)`);
          ctx.globalAlpha = form;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(X(a[f.i]), Y(a[f.i])); ctx.lineTo(X(a[j]), Y(a[j]));
          ctx.lineTo(X(b[j]), Y(b[j])); ctx.lineTo(X(b[f.i]), Y(b[f.i]));
          ctx.closePath(); ctx.fill();
          ctx.globalAlpha = form * (crown ? 0.22 : 0.1);
          ctx.strokeStyle = `hsl(${hue},70%,82%)`; ctx.lineWidth = 0.8; ctx.stroke();
        }
        // The keel at the very bottom of the stone.
        const last = rings[rings.length - 1];
        ctx.globalAlpha = form;
        ctx.fillStyle = `hsl(${hue},90%,${16 + 26 * (0.5 + 0.5 * Math.sin(la * 2))}%)`;
        ctx.beginPath();
        last.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
        ctx.closePath(); ctx.fill();

        // Light inside the stone, and two bands of sheen sliding across its face.
        const trace = (r: number[][]) => {
          ctx.beginPath();
          r.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
          ctx.closePath();
        };
        ctx.save();
        trace(rings[0]); ctx.clip();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 1;
        const gx = cx + L[0] * W * 0.3, gy = cy + L[1] * H * 0.3;
        const inner = ctx.createRadialGradient(gx, gy, 0, cx, cy, S);
        inner.addColorStop(0, `hsla(${hue - 4},100%,58%,${0.5 * form})`);
        inner.addColorStop(0.45, `hsla(${hue},100%,40%,${0.24 * form})`);
        inner.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = inner; ctx.fillRect(0, 0, W, H);
        for (const [speed, off, width, a] of [[0.33, 0, 0.16, 0.16], [0.21, 2.4, 0.06, 0.22]]) {
          const sx = cx + Math.sin(t * speed + off + tilt) * S * 1.3;
          const sheen = ctx.createLinearGradient(sx - S * 0.7, cy - S, sx + S * 0.7, cy + S);
          sheen.addColorStop(0.5 - width, "rgba(255,255,255,0)");
          sheen.addColorStop(0.5, `rgba(235,255,245,${a * form})`);
          sheen.addColorStop(0.5 + width, "rgba(255,255,255,0)");
          ctx.fillStyle = sheen; ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
        // A lit rim and a brighter table edge.
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = form * 0.55; ctx.strokeStyle = `hsl(${hue},80%,78%)`; ctx.lineWidth = 1.2;
        trace(rings[0]); ctx.stroke();
        ctx.globalAlpha = form * 0.35; ctx.lineWidth = 1;
        trace(rings[TABLE]); ctx.stroke();

        // Glints at the corners of the cut.
        if (t > 2 && t > nextSpark) {
          sparks.push({ k: (Math.random() * (TABLE + 2)) | 0, i: (Math.random() * 8) | 0, born: t, life: 0.7 + Math.random() * 0.9, size: 9 + Math.random() * 26 });
          nextSpark = t + 0.25 + Math.random() * (t < 5 ? 0.25 : 1.1);
        }
        ctx.globalCompositeOperation = "lighter";
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i], u = (t - s.born) / s.life;
          if (u >= 1) { sparks.splice(i, 1); continue; }
          const p = rings[s.k][s.i];
          star(X(p), Y(p), s.size * Math.sin(u * Math.PI), Math.sin(u * Math.PI));
        }
      }

      // The burst.
      ctx.globalCompositeOperation = "lighter";
      if (t < 1.1) {
        const u = t / 1.1;
        const r = S * (0.08 + 1.25 * (1 - Math.pow(1 - u, 3)));
        const fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        fl.addColorStop(0, `rgba(255,255,255,${(1 - u) * (1 - u)})`);
        fl.addColorStop(0.3, `hsla(${hue},90%,70%,${0.6 * (1 - u)})`);
        fl.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = fl; ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = (1 - u) * 0.7;
        ctx.strokeStyle = `hsl(${hue},80%,85%)`; ctx.lineWidth = 1.5 * (1 - u) + 0.3;
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 6.283); ctx.stroke();
      }
      if (t < 4.6) {
        const out = 1 - Math.exp(-3.2 * t);
        for (const b of bits) {
          const e = smooth(0.75 + b.delay * 0.5, 2.3 + b.delay, t);
          const bx = b.dx * b.far * out * S, by = (b.dy * b.far * out + 0.05 * t * t * (1 - e)) * S;
          const p = rings[b.k][b.i], q = rings[b.k][(b.i + 1) % 8];
          const tx = (p[0] + (q[0] - p[0]) * b.m) * zoom, ty = (p[1] + (q[1] - p[1]) * b.m) * zoom;
          const x = cx + bx + (tx - bx) * e;
          const y = cy + by + (ty - by) * e;
          const gone = 1 - smooth(2.2 + b.delay, 3.5 + b.delay, t);
          const a = gone * smooth(0, 0.08, t) * (0.45 + 0.55 * Math.sin(t * b.tw + b.ph));
          if (a <= 0.02) continue;
          const sz = b.size * (2.6 + 3.2 * (1 - e));
          ctx.globalAlpha = a;
          ctx.drawImage(b.white ? dotWhite : dotHue, x - sz, y - sz, sz * 2, sz * 2);
        }
      }

      // A deeper green at the foot of the page, so the words read over the stone.
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      const foot = ctx.createLinearGradient(0, H * 0.38, 0, H);
      foot.addColorStop(0, `hsla(${hue + 6},90%,6%,0)`);
      foot.addColorStop(0.5, `hsla(${hue + 6},90%,6%,.62)`);
      foot.addColorStop(1, `hsla(${hue + 6},90%,5%,.86)`);
      ctx.fillStyle = foot; ctx.fillRect(0, H * 0.38, W, H * 0.62);
    }

    const frame = (now: number) => {
      if (!t0) t0 = now;
      draw((now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => { tiltTo = ((e.clientX / window.innerWidth) - 0.5) * 3; };

    // Waiting one swipe away, the stone has not arrived yet, so nothing shows before it
    // forms. Leaving, the settled stone stays until the page is off screen.
    const rest = () => draw(still || seen.current ? 30 : 0);
    resize();
    const ro = new ResizeObserver(() => { resize(); if (still || !active) rest(); });
    ro.observe(canvas);
    let clear = 0;
    if (active && !still) {
      seen.current = true;
      raf = requestAnimationFrame(frame);
      window.addEventListener("pointermove", onMove, { passive: true });
    } else {
      rest();
      if (!still) clear = window.setTimeout(() => { seen.current = false; rest(); }, 900);
    }
    return () => {
      clearTimeout(clear);
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [active, hue]);

  return <canvas ref={ref} className="gemfx" aria-hidden="true" />;
}
