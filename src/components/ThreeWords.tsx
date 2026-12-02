import { useEffect, useRef, useState, type CSSProperties } from "react";
import { THREE } from "../content";
import { loadApi } from "./Playlist";

/**
 * T: the kids' show that is always on, and the three words it leaves behind.
 * KidsTV is a little television that plays the show's theme song.
 * ThreeBlocks are three toy blocks; each tap turns one over, with a chime,
 * to spell out the three words. Leaving the page resets both.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
export function KidsTV({ active, near }: { active: boolean; near: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);  // our own copy of the clip, when THREE.file is set
  const player = useRef<any>(null);
  const ready = useRef(false);
  const wanted = useRef(false);                 // power pressed before the player finished loading
  const [on, setOn] = useState(false);          // the set is switched on
  const [showing, setShowing] = useState(false); // the picture has actually started
  const [pressed, setPressed] = useState(false);

  // Build the player quietly as the page comes near, so the power button answers at once.
  useEffect(() => {
    if (!near || THREE.file || player.current) return;
    let dead = false;
    loadApi().then(() => {
      if (dead || !host.current || player.current) return;
      player.current = new window.YT.Player(host.current, {
        width: "100%", height: "100%", videoId: THREE.video,
        host: "https://www.youtube-nocookie.com",
        playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1 },
        events: {
          onReady: () => { ready.current = true; if (wanted.current) player.current.loadVideoById({ videoId: THREE.video, startSeconds: 0 }); },
          onStateChange: (e: any) => {
            // YouTube flashes its own play icon for a moment as a video starts; wait it out behind the dark glass.
            if (e.data === 1) window.setTimeout(() => { if (wanted.current) setShowing(true); }, 1800);
            if (e.data === 0) { setOn(false); setShowing(false); wanted.current = false; } // the song ended: set goes dark
          },
        },
      });
    });
    return () => { dead = true; };
  }, [near]);

  const power = (next: boolean) => {
    setOn(next); wanted.current = next;
    if (!next) setShowing(false);
    if (THREE.file) {
      const v = film.current;
      if (!v) return;
      if (next) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
      return;
    }
    try {
      if (next) { if (ready.current) player.current.loadVideoById({ videoId: THREE.video, startSeconds: 0 }); }
      else player.current?.stopVideo();
    } catch { /* player not ready yet */ }
  };
  // Leaving the page switches the set off.
  useEffect(() => { if (!active && wanted.current) power(false); }, [active]);

  return (
    <div className="tv-wrap">
      <div className="tv">
        <div className={`tv-screen${on ? " on" : ""}${showing ? " showing" : ""}`}>
          {/* The picture. It is taller than the screen so YouTube's own title bar and logo fall outside the glass. */}
          {THREE.file
            ? <video ref={film} className="tv-film" src={near ? THREE.file : undefined} playsInline preload="auto" aria-hidden="true"
                onPlaying={() => { if (wanted.current) setShowing(true); }}
                onEnded={() => { setOn(false); setShowing(false); wanted.current = false; }} />
            : <div className="tv-video" aria-hidden="true"><div ref={host} /></div>}
          <div className="tv-glass" aria-hidden="true"><i className="tv-standby" /></div>
        </div>
        <div className="tv-feet" aria-hidden="true"><i /><i /></div>
      </div>
      <div className="remote">
        <button
          type="button" className={`remote-power${on ? " on" : ""}${pressed ? "" : " nudge"}`}
          aria-label={on ? "Turn the TV off" : "Turn the TV on"} aria-pressed={on}
          onClick={() => { setPressed(true); power(!on); }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 3.500v8" /><path d="M6.700 6.800a7.500 7.500 0 1 0 10.600 0" /></svg>
        </button>
        <span className="remote-dots" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
      </div>
    </div>
  );
}

let audio: AudioContext | null = null;
function chime(step: number) {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const ctx = audio, now = ctx.currentTime;
    // A toy xylophone: do, mi, sol, then the full chord on the last block.
    const notes = [[523.25], [659.25], [783.99, 523.25, 659.25, 1046.5]][step] ?? [523.25];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      const t = now + i * 0.07;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1);
    });
  } catch { /* no sound is fine */ }
}

export function ThreeBlocks({ active }: { active: boolean }) {
  const [shown, setShown] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!active) setShown(0); }, [active]);
  const done = shown >= THREE.words.length;
  const tap = (i: number) => {
    if (i !== shown) return;          // they turn over in order
    chime(i);
    setShown(i + 1);
  };
  return (
    <div className={`three${done ? " done" : ""}`} ref={wrap}>
      <p className="three-lead">{THREE.lead}</p>
      <div className="three-row">
        {THREE.words.map((w, i) => (
          <button
            key={i} type="button"
            className={`block b${i}${i < shown ? " up" : ""}${i === shown ? " next" : ""}`}
            aria-label={i < shown ? w : `Block ${i + 1}, tap to turn it over`}
            onClick={() => tap(i)}
          >
            <span className="block-in">
              <span className="block-face front" aria-hidden="true">{i + 1}</span>
              <span className="block-face back">{w}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="three-hint" aria-hidden={done}>{done ? THREE.after : shown === 0 ? "Tap the blocks, one at a time" : " "}</p>
      {done && (
        <div className="three-hearts" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${(i % 7) * 0.12}s`, "--s": `${0.7 + ((i * 13) % 10) / 10}` } as CSSProperties}>♥</i>
          ))}
        </div>
      )}
    </div>
  );
}
