import { useEffect, useRef, useState, type CSSProperties } from "react";
import { OBLEAS } from "../content";

/**
 * O: tap the oblea and a hungry little character flies in and takes a bite.
 * Eight bites finish it, then a fresh one drops in. Crunch is synthesized;
 * "nom-a-nom" is a recorded clip if OBLEAS.nomClip is set, otherwise the
 * phone's own voice says it in a silly pitch.
 */

interface Bite { id: number; x: number; y: number; r: number; dots: { x: number; y: number; r: number }[] }

// Blobs of filling around the rim: runs of arequipe, then runs of blackberry.
const OOZE = Array.from({ length: 22 }, (_, i) => ({
  a: (i / 22) * 6.283 + 0.1,
  d: 110 + ((i * 7) % 5),
  r: 13 + ((i * 5) % 4) * 2.5 + (Math.sin((i / 22) * 6.283 + 0.1) > 0.3 ? 4 : 0), // heavier along the bottom
  mora: Math.floor(i / 3) % 2 === 1,
}));

const RIM = 7;
const ORDER = [0, 3, 6, 2, 5, 1, 4]; // jump around the edge instead of going in a circle
const LINES = [
  "", "One down.", "Two. Still hungry.", "Three. This is getting expensive.", "Four. Somebody stop this.",
  "Five. No regrets.", "Six. We need more arequipe. And more mora.", "Seven. Call the oblea lady.",
];

let audio: AudioContext | null = null;
function crunch() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const ctx = audio, now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const len = 0.07 + Math.random() * 0.04;
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
      const d = buf.getChannelData(0);
      // Crackle: noise with random dropouts, fading fast.
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (Math.random() < 0.55 ? 1 : 0.15) * Math.pow(1 - j / d.length, 2.2);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1400 + Math.random() * 2600; band.Q.value = 0.8;
      const gain = ctx.createGain(); gain.gain.value = 0.9;
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start(now + i * 0.115 + Math.random() * 0.02);
    }
  } catch { /* no sound is fine */ }
}

let clip: HTMLAudioElement | null = null;
function nom() {
  try {
    if (OBLEAS.nomClip) {
      clip ??= new Audio(OBLEAS.nomClip);
      clip.currentTime = 0;
      clip.play().catch(() => {});
      return;
    }
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance("nom a nom");
    u.pitch = 2; u.rate = 1.2; u.volume = 1;
    speechSynthesis.speak(u);
  } catch { /* no sound is fine */ }
}

export function ObleaGame() {
  const [bites, setBites] = useState<Bite[]>([]);
  const [eaten, setEaten] = useState(0);
  const [fly, setFly] = useState({ x: 0, y: 900, instant: true });
  const [here, setHere] = useState(false); // the muncher only exists on the page mid-bite
  const [chomping, setChomping] = useState(false);
  const [touched, setTouched] = useState(false);

  const live = useRef({ n: 0, busy: false, pending: 0, base: Math.random() * 6.283, id: 0 });
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };

  function bite() {
    const s = live.current;
    setTouched(true);
    if (s.busy) { s.pending = Math.min(s.pending + 1, 3); return; }
    s.busy = true;

    const last = s.n >= RIM;
    const a = last ? Math.PI / 2 : s.base + (ORDER[s.n] * 6.283) / RIM;
    const x = last ? 0 : Math.cos(a) * 105, y = last ? 0 : Math.sin(a) * 105, r = last ? 80 : 62;
    // Tooth marks along the side of the bite that faces the middle.
    const back = Math.atan2(-y, -x);
    const dots = (last ? [0, 45, 90, 135, 180, 225, 270, 315] : [-64, -32, 0, 32, 64]).map((deg) => {
      const t = back + (deg * Math.PI) / 180;
      return { x: x + Math.cos(t) * r, y: y + Math.sin(t) * r, r: r * 0.27 };
    });
    const from = { x: Math.cos(a) * 760, y: Math.sin(a) * 760 };

    setHere(true);
    setFly({ ...from, instant: true });                                   // wait just off the page
    later(30, () => setFly({ x, y: y - 22, instant: false }));            // lunge, mouth first
    later(230, () => {
      setChomping(true);
      setBites((b) => [...b, { id: ++s.id, x, y, r, dots }]);
      if (OBLEAS.sound) { crunch(); nom(); }
    });
    later(640, () => { setChomping(false); setFly({ ...from, instant: false }); });
    later(900, () => {
      s.n++;
      if (last) { s.n = 0; s.base = Math.random() * 6.283; setBites([]); setEaten((e) => e + 1); }
      s.busy = false;
      if (s.pending === 0) setHere(false);
      if (s.pending > 0) { s.pending--; bite(); }
    });
  }

  const lastBite = bites[bites.length - 1];
  const line = eaten < LINES.length ? LINES[eaten] : `${eaten} obleas. Legendary.`;

  return (
    <div className="oblea-game">
      <svg
        className="oblea-stage" viewBox="-200 -205 400 410" role="button" tabIndex={0}
        aria-label="An oblea. Tap to take a bite."
        onPointerDown={(e) => { e.preventDefault(); bite(); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bite(); } }}
      >
        <defs>
          <radialGradient id="ob-top" cx="38%" cy="32%" r="80%">
            <stop offset="0" stopColor="#fdf0cd" /><stop offset="0.6" stopColor="#f3d594" /><stop offset="1" stopColor="#e3ba6c" />
          </radialGradient>
          <radialGradient id="ob-face" cx="38%" cy="30%" r="80%">
            <stop offset="0" stopColor="#ffa9bb" /><stop offset="1" stopColor="#e9627f" />
          </radialGradient>
          <clipPath id="ob-round"><circle r="109" /></clipPath>
          <mask id="ob-bites" maskUnits="userSpaceOnUse" x="-200" y="-205" width="400" height="410">
            <rect x="-200" y="-205" width="400" height="410" fill="#fff" />
            {bites.map((b) => (
              <g key={b.id} fill="#000">
                <circle cx={b.x} cy={b.y} r={b.r} />
                {b.dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
              </g>
            ))}
          </mask>
        </defs>

        {/* The oblea: two wafers with arequipe squeezing out between them. */}
        <g key={eaten} className="oblea-drop">
          <ellipse cx="6" cy="128" rx="104" ry="11" fill="#1d1b18" opacity=".1" />
          <g mask="url(#ob-bites)">
            {/* Bottom wafer */}
            <circle cx="4" cy="7" r="118" fill="#e2bd74" stroke="#cfa459" strokeWidth="1.5" />
            {/* Filling squeezed out all the way round: arequipe and blackberry sauce */}
            {OOZE.map((o, i) => {
              const x = Math.cos(o.a) * o.d + 2, y = Math.sin(o.a) * o.d + 4;
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r={o.r} fill={o.mora ? "#4f1643" : "#b3651f"} />
                  <circle cx={x + Math.cos(o.a) * o.r * 0.25 - 2} cy={y + Math.sin(o.a) * o.r * 0.25 - 3} r={o.r * 0.28} fill={o.mora ? "#a03d86" : "#e3ad62"} opacity=".7" />
                </g>
              );
            })}
            {/* Drips running down from the lower edge */}
            <path d="M-62,104 C-64,122 -66,134 -58,138 C-50,140 -48,128 -48,110 Z" fill="#4f1643" />
            <path d="M34,116 C32,134 32,150 40,152 C48,152 48,136 48,112 Z" fill="#b3651f" />
            <path d="M84,88 C86,100 88,110 94,110 C100,108 98,96 96,82 Z" fill="#4f1643" />
            {/* Top wafer */}
            <circle cx="-2" cy="-3" r="117" fill="url(#ob-top)" stroke="#d9b068" strokeWidth="1.5" />
            <g transform="translate(-2 -3)">
              <g clipPath="url(#ob-round)" stroke="#c4974a" strokeOpacity=".3" strokeWidth="1.2" fill="none">
                {Array.from({ length: 17 }, (_, i) => <path key={`a${i}`} d={`M${-112 + i * 14} -112V112`} />)}
                {Array.from({ length: 17 }, (_, i) => <path key={`b${i}`} d={`M-112 ${-112 + i * 14}H112`} />)}
              </g>
              <circle r="109" fill="none" stroke="#c4974a" strokeOpacity=".5" strokeWidth="2" />
              <circle r="102" fill="none" stroke="#fff6dc" strokeOpacity=".6" strokeWidth="1" />
              <g fill="#c98f3f" opacity=".22">
                <ellipse cx="-40" cy="30" rx="20" ry="12" /><ellipse cx="46" cy="-52" rx="14" ry="9" /><ellipse cx="30" cy="62" rx="10" ry="7" />
              </g>
            </g>
          </g>
        </g>

        {/* Crumbs from the latest bite. */}
        {lastBite && (
          <g key={`c${lastBite.id}`} className="crumbs">
            {Array.from({ length: 10 }, (_, i) => {
              const t = (i / 10) * 6.283 + lastBite.id, d = 50 + ((i * 37) % 60);
              return (
                <circle
                  key={i} cx={lastBite.x} cy={lastBite.y} r={2 + (i % 3) * 1.4} fill={["#e9c680", "#b3651f", "#e9c680", "#4f1643"][i % 4]}
                  style={{ "--dx": `${Math.cos(t) * d}px`, "--dy": `${Math.sin(t) * d + 30}px` } as CSSProperties}
                />
              );
            })}
          </g>
        )}

        {/* The muncher. */}
        <g className={`muncher${fly.instant ? " instant" : ""}`} style={{ transform: `translate(${fly.x}px, ${fly.y}px)`, visibility: here ? "visible" : "hidden" }}>
          <g className={chomping ? "chomp" : ""}>
            <path d="M-6,-70 C-10,-96 14,-100 12,-84 C10,-74 -2,-78 2,-86" fill="none" stroke="#8a4a2a" strokeWidth="5" strokeLinecap="round" />
            <circle cx="-74" cy="14" r="15" fill="#e9627f" /><circle cx="74" cy="14" r="15" fill="#e9627f" />
            <ellipse rx="74" ry="72" fill="url(#ob-face)" />
            <circle cx="-46" cy="8" r="12" fill="#ff8fa6" opacity=".8" /><circle cx="46" cy="8" r="12" fill="#ff8fa6" opacity=".8" />
            <circle cx="-25" cy="-26" r="19" fill="#fff" /><circle cx="25" cy="-26" r="19" fill="#fff" />
            <circle cx="-20" cy="-21" r="8.5" fill="#1d1b18" /><circle cx="19" cy="-22" r="8.5" fill="#1d1b18" />
            <circle cx="-23" cy="-25" r="3" fill="#fff" /><circle cx="16" cy="-26" r="3" fill="#fff" />
            <g className="mouth">
              <ellipse cy="22" rx="36" ry="27" fill="#5a1020" />
              <ellipse cy="38" rx="20" ry="10" fill="#e8566f" />
              <rect x="-13" y="-6" width="11" height="12" rx="3" fill="#fff" /><rect x="2" y="-6" width="11" height="12" rx="3" fill="#fff" />
            </g>
          </g>
        </g>

        {/* What the baby says. */}
        {lastBite && (
          <g key={`n${lastBite.id}`} transform={`translate(0 ${lastBite.y > 10 ? -150 : 168}) rotate(${((lastBite.id * 47) % 17) - 8})`}>
            <text className="nom" textAnchor="middle">NOM-A-NOM!</text>
          </g>
        )}

        {!touched && (
          <g className="tapme">
            <text x="118" y="-150" textAnchor="middle">tap me</text>
            <path d="M112,-140 C108,-122 98,-110 84,-102 M84,-102 l14,-2 M84,-102 l5,-13" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <p className="oblea-count" aria-live="polite">{line || " "}</p>
    </div>
  );
}
