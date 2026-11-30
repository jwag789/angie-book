import { useEffect, useRef } from "react";
import { calm } from "./bits";

/**
 * D: a cross made of light in a deep night sky. It begins as a single point,
 * the beams draw themselves, then rays break out through slow clouds and
 * small lights rise around it. Drawn live on a canvas, full page.
 */
export function CrossLight({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = calm();
    let W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;

    const smooth = (a: number, b: number, x: number) => {
      const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };

    // Rays: each has its own direction, reach, width and slow shimmer.
    const rays = Array.from({ length: 46 }, (_, i) => ({
      a: (i / 46) * 6.283 + (Math.random() - 0.5) * 0.09,
      len: 0.55 + Math.random() * 0.75,
      w: 0.006 + Math.random() * 0.02,
      f: 0.25 + Math.random() * 0.7, p: Math.random() * 6.283,
    }));
    // Clouds: soft masses ringed around the light, drifting.
    const clouds = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * 6.283 + Math.random() * 0.3;
      return { a, d: 0.62 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.32, sp: (Math.random() - 0.5) * 0.02, p: Math.random() * 6.283 };
    });
    // Small lights rising.
    const motes = Array.from({ length: 110 }, () => ({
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
      const cx = W / 2, cy = H * 0.255;              // where the beams cross
      const point = smooth(0.1, 0.9, t);             // the first light
      const up = smooth(0.5, 1.9, t);                // the upright draws
      const across = smooth(1.5, 2.5, t);            // then the crossbeam
      const glory = smooth(2.0, 4.6, t);             // then everything opens
      const breath = 0.5 + 0.5 * Math.sin(t * 0.7);

      // Night, deep blue to violet, warmed around the light.
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#0a1030"); sky.addColorStop(0.5, "#141338"); sky.addColorStop(1, "#0b0c22");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = "lighter";
      const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 1.05);
      const b = 0.1 * point + glory * (0.5 + 0.06 * breath);
      bloom.addColorStop(0, `rgba(255,236,190,${b})`);
      bloom.addColorStop(0.18, `rgba(246,196,110,${b * 0.62})`);
      bloom.addColorStop(0.5, `rgba(150,110,190,${b * 0.2})`);
      bloom.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bloom; ctx.fillRect(0, 0, W, H);

      // Rays, turning very slowly.
      if (glory > 0) {
        const turn = t * 0.018;
        for (const r of rays) {
          const a = r.a + turn;
          const flick = 0.55 + 0.45 * Math.sin(t * r.f + r.p);
          const len = S * r.len * (0.35 + 0.65 * glory) * (0.9 + 0.1 * flick);
          const w = r.w * (0.7 + 0.3 * flick);
          const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
          const g = ctx.createLinearGradient(cx, cy, ex, ey);
          g.addColorStop(0, `rgba(255,240,205,${0.34 * glory * flick})`);
          g.addColorStop(0.4, `rgba(250,205,120,${0.13 * glory * flick})`);
          g.addColorStop(1, "rgba(250,205,120,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a - w) * len, cy + Math.sin(a - w) * len);
          ctx.lineTo(cx + Math.cos(a + w) * len, cy + Math.sin(a + w) * len);
          ctx.closePath(); ctx.fill();
        }
      }

      // Clouds: lit warm on the side facing the light, dark blue where they overlap the edges.
      for (const c of clouds) {
        const a = c.a + t * c.sp;
        const d = S * c.d * (1.12 - 0.12 * glory);
        const x = cx + Math.cos(a) * d * 0.95, y = cy + Math.sin(a) * d * 0.8 + Math.sin(t * 0.2 + c.p) * 6;
        const r = S * c.r;
        ctx.globalCompositeOperation = "source-over";
        const dark = ctx.createRadialGradient(x, y, 0, x, y, r);
        dark.addColorStop(0, "rgba(16,18,52,.6)"); dark.addColorStop(0.6, "rgba(16,18,52,.3)"); dark.addColorStop(1, "rgba(16,18,52,0)");
        ctx.fillStyle = dark; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "lighter";
        const lx = x - Math.cos(a) * r * 0.45, ly = y - Math.sin(a) * r * 0.45; // the lit side
        const lit = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.75);
        const la = 0.2 * glory;
        lit.addColorStop(0, `rgba(255,214,150,${la})`); lit.addColorStop(0.5, `rgba(214,150,170,${la * 0.4})`); lit.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lit; ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
      }

      // The cross.
      ctx.globalCompositeOperation = "lighter";
      const Hc = Math.min(H * 0.31, W * 0.78);       // full height of the upright
      const top = cy - Hc * 0.3, bottom = cy + Hc * 0.7;
      const arm = Hc * 0.3;
      const thick = Math.max(3, Hc * 0.026);
      const beam = (x1: number, y1: number, x2: number, y2: number, k: number) => {
        if (k <= 0) return;
        ctx.lineCap = "round";
        for (const [w, col, blur] of [
          [thick * 7, `rgba(246,190,96,${0.1 * k})`, thick * 10],
          [thick * 3, `rgba(255,214,140,${0.3 * k})`, thick * 5],
          [thick * 1.25, `rgba(255,240,205,${0.85 * k})`, thick * 2],
          [thick * 0.5, `rgba(255,255,255,${k})`, 0],
        ] as [number, string, number][]) {
          ctx.shadowColor = "rgba(255,210,130,.9)"; ctx.shadowBlur = blur;
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      };
      const glow = 0.82 + 0.18 * breath;
      // The upright grows out from the crossing point, the crossbeam from the centre.
      beam(cx, cy - (cy - top) * up, cx, cy + (bottom - cy) * up, up * glow);
      beam(cx - arm * across, cy, cx + arm * across, cy, across * glow);

      // The heart of the light.
      const core = S * (0.05 + 0.17 * glory + 0.012 * breath);
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, core);
      cg.addColorStop(0, `rgba(255,255,255,${0.95 * point})`);
      cg.addColorStop(0.3, `rgba(255,232,180,${0.5 * point})`);
      cg.addColorStop(1, "rgba(255,220,150,0)");
      ctx.fillStyle = cg; ctx.fillRect(cx - core, cy - core, core * 2, core * 2);

      // Small lights rising.
      for (const m of motes) {
        const y = (((m.y - t * m.v) % 1) + 1) % 1;
        const x = m.x + Math.sin(t * 0.3 + m.p) * 0.012;
        const a = glory * (0.25 + 0.75 * Math.max(0, Math.sin(t * m.tw + m.p))) * Math.sin(y * Math.PI);
        if (a < 0.02) continue;
        const s = m.s * 3.2;
        ctx.globalAlpha = a * 0.8;
        ctx.drawImage(dot, x * W - s, y * H - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;

      // Deeper night at the foot of the page, so the words read.
      ctx.globalCompositeOperation = "source-over";
      const foot = ctx.createLinearGradient(0, H * 0.5, 0, H);
      foot.addColorStop(0, "rgba(8,9,28,0)"); foot.addColorStop(0.5, "rgba(8,9,28,.66)"); foot.addColorStop(1, "rgba(8,9,28,.9)");
      ctx.fillStyle = foot; ctx.fillRect(0, H * 0.5, W, H * 0.5);
    }

    const frame = (now: number) => {
      if (!t0) t0 = now;
      draw((now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    };

    resize();
    const ro = new ResizeObserver(() => { resize(); if (still || !active) draw(40); });
    ro.observe(canvas);
    if (active && !still) raf = requestAnimationFrame(frame);
    else draw(40);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [active]);

  return <canvas ref={ref} className="gemfx" aria-hidden="true" />;
}
