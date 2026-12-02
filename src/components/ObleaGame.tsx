import { useEffect, useRef, useState, type CSSProperties } from "react";
import { OBLEAS } from "../content";

/**
 * O: tap the oblea and Noah swoops in and takes a bite.
 * Eight bites finish it, then a fresh one drops in. The oblea and Noah are
 * illustrations; the bites are cut out of the oblea with a mask. The crunch
 * is synthesized. "nom-a-NOM" is a recorded clip if OBLEAS.nomClip is set,
 * otherwise the phone's own voice, with the last NOM higher and louder.
 */

interface Bite { id: number; x: number; y: number; r: number; dots: { x: number; y: number; r: number }[] }

const RIM = 7;
const ORDER = [0, 3, 6, 2, 5, 1, 4]; // jump around the edge instead of going in a circle

// The oblea picture is drawn 262 wide so its wafer matches the bite circle (radius 120).
const OB = 262;
// Noah is drawn this wide. His mouth sits at 50% across and 57% down his picture.
const NOAH = 210, MOUTH_X = 0.5, MOUTH_Y = 0.57;

let audio: AudioContext | null = null;
function ctxNow() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  return audio;
}

function crunch() {
  try {
    const ctx = ctxNow(), now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const len = 0.07 + Math.random() * 0.04;
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
      const d = buf.getChannelData(0);
      // Crackle: noise with random dropouts, fading fast.
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (Math.random() < 0.55 ? 1 : 0.15) * Math.pow(1 - j / d.length, 2.2);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1400 + Math.random() * 2600; band.Q.value = 0.8;
      const gain = ctx.createGain(); gain.gain.value = 0.55;
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start(now + i * 0.115 + Math.random() * 0.02);
    }
  } catch { /* no sound is fine */ }
}

/**
 * "nom-a-NOM" in the phone's own voice. It is spoken in two breaths so the
 * last NOM can be pitched higher and said louder and slower than the rest.
 */
function nomVoice() {
  // The original: the phone's own voice, all in one breath, pitched right up.
  if (!("speechSynthesis" in window)) return;
  // Cut off a nom that is still going, but never cancel an idle voice: on iPhones a
  // cancel right before speaking can swallow the new words.
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  if (speechSynthesis.paused) speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance("nom a nom");
  u.pitch = 2; u.rate = 1.2; u.volume = 1;
  held.u = u; // held on to, or the phone may drop it before it is spoken
  speechSynthesis.speak(u);
}
const held: { u: SpeechSynthesisUtterance | null } = { u: null };

let clip: HTMLAudioElement | null = null;
function nom() {
  try {
    if (OBLEAS.nomClip) {
      clip ??= new Audio(OBLEAS.nomClip);
      clip.currentTime = 0;
      clip.play().catch(() => {});
      return;
    }
    nomVoice();
  } catch { /* no sound is fine */ }
}

// A phone only lets a page speak (or play a clip) once it has done so directly inside
// a tap. The bite's own nom comes a moment after the tap, on a timer, which does not
// count. So the very first nom is said from the tap itself, and that opens the way
// for all the timed ones after it.
let voiceOpen = false, saidByTap = false;
function openVoice() {
  if (voiceOpen || !OBLEAS.sound) return;
  voiceOpen = true; saidByTap = true;
  try { ctxNow(); } catch { /* no sound is fine */ }
  nom();
}
function timedNom() {
  if (saidByTap) { saidByTap = false; return; } // the tap has just said this one
  if (voiceOpen) nom();
}

export function ObleaGame() {
  const [bites, setBites] = useState<Bite[]>([]);
  const [eaten, setEaten] = useState(0);
  const [fly, setFly] = useState({ x: 0, y: 900, instant: true });
  const [here, setHere] = useState(false); // Noah only exists on the page mid-bite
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
    const x = last ? 0 : Math.cos(a) * 105, y = last ? 0 : Math.sin(a) * 105, r = last ? 84 : 64;
    // Tooth marks along the side of the bite that faces the middle.
    const back = Math.atan2(-y, -x);
    const dots = (last ? [0, 45, 90, 135, 180, 225, 270, 315] : [-64, -32, 0, 32, 64]).map((deg) => {
      const t = back + (deg * Math.PI) / 180;
      return { x: x + Math.cos(t) * r, y: y + Math.sin(t) * r, r: r * 0.27 };
    });
    const from = { x: Math.cos(a) * 760, y: Math.sin(a) * 760 };

    setHere(true);
    setFly({ ...from, instant: true });                       // wait just off the page
    later(30, () => setFly({ x, y, instant: false }));        // lunge, mouth first
    later(240, () => {
      setChomping(true);
      setBites((b) => [...b, { id: ++s.id, x, y, r, dots }]);
      if (OBLEAS.sound) { crunch(); timedNom(); }
    });
    later(760, () => { setChomping(false); setFly({ ...from, instant: false }); });
    later(1020, () => {
      s.n++;
      if (last) { s.n = 0; s.base = Math.random() * 6.283; setBites([]); setEaten((e) => e + 1); }
      s.busy = false;
      if (s.pending === 0) setHere(false);
      if (s.pending > 0) { s.pending--; bite(); }
    });
  }

  const lastBite = bites[bites.length - 1];

  return (
    <div className="oblea-game">
      <svg
        className="oblea-stage" viewBox="-200 -205 400 410" role="button" tabIndex={0}
        aria-label="An oblea. Tap to take a bite."
        onPointerDown={(e) => { e.preventDefault(); bite(); }}
        onClick={openVoice}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openVoice(); bite(); } }}
      >
        <defs>
          <mask id="ob-bites" maskUnits="userSpaceOnUse" x="-200" y="-205" width="400" height="410">
            <rect x="-200" y="-205" width="400" height="410" fill="#fff" />
            {bites.map((b) => (
              <g key={b.id} fill="#000">
                <circle cx={b.x} cy={b.y} r={b.r} />
                {b.dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
              </g>
            ))}
          </mask>
          {/* Noah's picture ends at his chest; fade that edge away. */}
          <linearGradient id="ob-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.8" stopColor="#fff" /><stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id="ob-noah" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#ob-fade)" /></mask>
        </defs>

        {/* The oblea: two wafers with arequipe and blackberry sauce oozing out. */}
        <g key={eaten} className="oblea-drop">
          <ellipse cx="4" cy="134" rx="108" ry="12" fill="#1d1b18" opacity=".1" />
          <g mask="url(#ob-bites)">
            <image href="media/oblea.webp" x={-OB / 2} y={-OB / 2 + 4} width={OB} height={OB} preserveAspectRatio="xMidYMid meet" />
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

        {/* Noah: mouth open as he arrives, then chewing. */}
        <g className={`muncher${fly.instant ? " instant" : ""}`} style={{ transform: `translate(${fly.x}px, ${fly.y}px)`, visibility: here ? "visible" : "hidden" }}>
          <g className={chomping ? "chomp" : ""} mask="url(#ob-noah)">
            <image className="noah-open" href="media/noah-bite-open.webp" x={-NOAH * MOUTH_X} y={-NOAH * MOUTH_Y} width={NOAH} height={NOAH} />
            <image className="noah-chew" href="media/noah-bite-chew.webp" x={-NOAH * MOUTH_X} y={-NOAH * MOUTH_Y} width={NOAH} height={NOAH} />
          </g>
        </g>

        {/* What he says. */}
        {lastBite && (
          <g key={`n${lastBite.id}`} transform={`translate(0 ${lastBite.y > 10 ? -160 : 176}) rotate(${((lastBite.id * 47) % 17) - 8})`}>
            <text className="nom" textAnchor="middle">NOM-A-<tspan className="nom-big">NOM!</tspan></text>
          </g>
        )}

        {!touched && (
          <g className="tapme">
            <text x="118" y="-150" textAnchor="middle">tap me</text>
            <path d="M112,-140 C108,-122 98,-110 84,-102 M84,-102 l14,-2 M84,-102 l5,-13" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
