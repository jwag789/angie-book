import { useEffect, useRef } from "react";
import { calm } from "./bits";

/**
 * D: a Star of David and a cross, side by side, drawn in warm light in a deep
 * night sky. Each one traces itself in quietly, then they glow together like
 * two candles, with slow clouds and small lights rising around them.
 * Drawn live on a canvas, full page.
 */
export function CrossLight({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = calm();
    let W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;

    const smooth = (a: number, b: number, x: number) => {
      const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };

    // Clouds: soft masses ringed around the light, drifting.
    const clouds = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * 6.283 + Math.random() * 0.3;
      return { a, d: 0.62 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.32, sp: (Math.random() - 0.5) * 0.02, p: Math.random() * 6.283 };
    });
    // Small lights rising.
    const motes = Array.from({ length: 70 }, () => ({
      x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 1.8,
      v: 0.012 + Math.random() * 0.03, tw: 0.6 + Math.random() * 2.4, p: Math.random() * 6.283,
    }));

    const dot = document.createElement("canvas");
    dot.width = dot.height = 64;
    {
      const g = dot.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,226,160,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }

    function draw(t: number) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const S = Math.hypot(W, H) / 2;
      const cy = H * 0.2;                             // the height both signs sit at
      const sx = W * 0.29, kx = W * 0.71;             // star on the left, cross on the right
      const mx = W / 2;
      const size = Math.min(H * 0.2, W * 0.36);       // how tall each one is
      const star = smooth(0.2, 2.0, t);               // the star traces itself
      const up = smooth(1.2, 2.4, t);                 // then the upright of the cross
      const across = smooth(2.0, 2.9, t);             // then its crossbeam
      const glory = smooth(1.0, 4.2, t);              // the glow comes up slowly
      const breath = 0.5 + 0.5 * Math.sin(t * 0.6);

      // Night, deep blue to violet.
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#080c26"); sky.addColorStop(0.5, "#11102f"); sky.addColorStop(1, "#090a1d");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      // A soft pool of candlelight around each sign, and a fainter one joining them.
      ctx.globalCompositeOperation = "lighter";
      const pool = (x: number, r: number, k: number) => {
        if (k <= 0) return;
        const g = ctx.createRadialGradient(x, cy, 0, x, cy, r);
        g.addColorStop(0, `rgba(255,226,170,${0.3 * k})`);
        g.addColorStop(0.3, `rgba(244,186,104,${0.14 * k})`);
        g.addColorStop(0.65, `rgba(150,110,190,${0.05 * k})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(x - r, cy - r, r * 2, r * 2);
      };
      const lift = 0.9 + 0.1 * breath;
      pool(sx, size * 1.9, star * glory * lift);
      pool(kx, size * 1.9, up * glory * lift);
      pool(mx, S * 0.8, glory * 0.55 * lift);

      // Clouds: lit warm on the side facing the light, dark blue where they overlap the edges.
      for (const c of clouds) {
        const a = c.a + t * c.sp;
        const d = S * c.d * (1.12 - 0.08 * glory);
        const x = mx + Math.cos(a) * d * 0.95, y = cy + Math.sin(a) * d * 0.8 + Math.sin(t * 0.2 + c.p) * 6;
        const r = S * c.r;
        ctx.globalCompositeOperation = "source-over";
        const dark = ctx.createRadialGradient(x, y, 0, x, y, r);
        dark.addColorStop(0, "rgba(14,16,46,.6)"); dark.addColorStop(0.6, "rgba(14,16,46,.3)"); dark.addColorStop(1, "rgba(14,16,46,0)");
        ctx.fillStyle = dark; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "lighter";
        const lx = x - Math.cos(a) * r * 0.45, ly = y - Math.sin(a) * r * 0.45; // the lit side
        const lit = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.75);
        const la = 0.1 * glory;
        lit.addColorStop(0, `rgba(255,214,150,${la})`); lit.addColorStop(0.5, `rgba(214,150,170,${la * 0.4})`); lit.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lit; ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
      }

      // A line of light: a wide soft glow, a warm body and a white core. `k` is how
      // much of it has been drawn so far, `a` how bright it is.
      ctx.globalCompositeOperation = "lighter";
      const thick = Math.max(2.5, size * 0.03);
      const light = (pts: [number, number][], closed: boolean, k: number, a: number) => {
        if (k <= 0) return;
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (closed) len += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.setLineDash(k < 1 ? [len * k, len] : []);
        for (const [w, col, blur] of [
          [thick * 6, `rgba(246,190,96,${0.09 * a})`, thick * 9],
          [thick * 2.6, `rgba(255,214,140,${0.28 * a})`, thick * 4],
          [thick * 1.15, `rgba(255,240,205,${0.85 * a})`, thick * 2],
          [thick * 0.45, `rgba(255,255,255,${a})`, 0],
        ] as [number, string, number][]) {
          ctx.shadowColor = "rgba(255,210,130,.9)"; ctx.shadowBlur = blur;
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          if (closed && k >= 1) ctx.closePath();
          else if (closed) ctx.lineTo(pts[0][0], pts[0][1]);
          ctx.stroke();
        }
        ctx.shadowBlur = 0; ctx.setLineDash([]);
      };
      const glow = 0.8 + 0.2 * breath;

      // The Star of David: two triangles, one pointing up and one down.
      const r = size / 2;
      const tri = (flip: number): [number, number][] => [0, 1, 2].map((i) => {
        const a = -Math.PI / 2 * flip + (i * 2 * Math.PI) / 3;
        return [sx + Math.cos(a) * r, cy + Math.sin(a) * r];
      });
      light(tri(1), true, smooth(0, 0.6, star), glow);
      light(tri(-1), true, smooth(0.4, 1, star), glow);

      // The cross: the upright grows out from where the beams meet, then the crossbeam.
      const top = cy - size / 2, bottom = cy + size / 2;
      const meet = top + size * 0.31, arm = size * 0.3;
      if (up > 0) light([[kx, meet - (meet - top) * up], [kx, meet + (bottom - meet) * up]], false, 1, up * glow);
      if (across > 0) light([[kx - arm * across, meet], [kx + arm * across, meet]], false, 1, across * glow);

      // Small lights rising.
      for (const m of motes) {
        const y = (((m.y - t * m.v) % 1) + 1) % 1;
        const x = m.x + Math.sin(t * 0.3 + m.p) * 0.012;
        const a = glory * (0.25 + 0.75 * Math.max(0, Math.sin(t * m.tw + m.p))) * Math.sin(y * Math.PI);
        if (a < 0.02) continue;
        const s = m.s * 2.8;
        ctx.globalAlpha = a * 0.6;
        ctx.drawImage(dot, x * W - s, y * H - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;

      // Deeper night down the page, so the words read.
      ctx.globalCompositeOperation = "source-over";
      const foot = ctx.createLinearGradient(0, H * 0.34, 0, H);
      foot.addColorStop(0, "rgba(8,9,28,0)"); foot.addColorStop(0.45, "rgba(8,9,28,.6)"); foot.addColorStop(1, "rgba(8,9,28,.88)");
      ctx.fillStyle = foot; ctx.fillRect(0, H * 0.34, W, H * 0.66);
    }

    const frame = (now: number) => {
      if (!t0) t0 = now;
      draw((now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    };

    // Waiting one swipe away, the sky is empty, so nothing shows before the signs draw
    // themselves. Leaving, the finished picture stays until the page is off screen.
    const rest = () => draw(still || seen.current ? 40 : 0);
    resize();
    const ro = new ResizeObserver(() => { resize(); if (still || !active) rest(); });
    ro.observe(canvas);
    let clear = 0;
    if (active && !still) { seen.current = true; raf = requestAnimationFrame(frame); }
    else { rest(); if (!still) clear = window.setTimeout(() => { seen.current = false; rest(); }, 900); }
    return () => { cancelAnimationFrame(raf); clearTimeout(clear); ro.disconnect(); };
  }, [active]);

  return <canvas ref={ref} className="gemfx" aria-hidden="true" />;
}
