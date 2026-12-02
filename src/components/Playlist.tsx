import { useCallback, useEffect, useRef, useState } from "react";
import { SONGS, DRAFT, type Song } from "../content";

/**
 * S: the page is a playlist in a music app. Sound only, and the page draws its
 * own controls. A song with its own file (Song.file) plays from the book itself;
 * one without plays from a YouTube player kept out of sight, which is the only
 * case where an ad can turn up. A song can be played in parts (for example a spoken intro, then
 * a jump to the chorus) with a short fade between them.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let apiPromise: Promise<void> | null = null;
export function loadApi() {
  apiPromise ??= new Promise<void>((resolve) => {
    if (window.YT?.Player) return resolve();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return apiPromise;
}

const FADE = 1.1; // seconds
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const partsOf = (s: Song) => (s.parts?.length ? s.parts : [{ from: s.start ?? 0 }]);

/** An <audio> element answering to the same few calls the YouTube player takes. */
function localPlayer(el: HTMLAudioElement) {
  return {
    setVolume: (v: number) => { try { el.volume = Math.max(0, Math.min(1, v / 100)); } catch { /* iPhones fix the volume */ } },
    loadVideoById: ({ videoId, startSeconds }: { videoId: string; startSeconds: number }) => {
      el.src = startSeconds > 0 ? `${videoId}#t=${startSeconds}` : videoId;
      el.play().catch(() => {});
    },
    stopVideo: () => { el.pause(); },
    pauseVideo: () => { el.pause(); },
    playVideo: () => { el.play().catch(() => {}); },
    seekTo: (t: number) => { el.currentTime = t; },
    getCurrentTime: () => el.currentTime,
    getDuration: () => (Number.isFinite(el.duration) ? el.duration : 0),
  };
}

export function Playlist({ active, near, caption }: { active: boolean; near: boolean; caption?: string }) {
  const songs = SONGS.filter((s) => DRAFT || s.file || s.youtube);
  const needsYouTube = songs.some((s) => !s.file && s.youtube);
  const host = useRef<HTMLDivElement>(null);
  const tape = useRef<HTMLAudioElement>(null);
  const yt = useRef<any>(null);       // the hidden YouTube player, if any song needs it
  const local = useRef<any>(null);    // our own audio element, for songs with a file
  const player = useRef<any>(null);   // whichever of the two is playing the current song
  const st = useRef({ ready: false, current: null as number | null, part: 0, fading: false, queued: null as number | null, easeIn: false });
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState({ at: 0, of: 0 });

  const fade = (to: number, then?: () => void) => {
    const p = player.current, from = to === 0 ? 100 : 0, steps = 11;
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      try { p.setVolume(from + ((to - from) * i) / steps); } catch { /* player gone */ }
      if (i >= steps) { clearInterval(id); then?.(); }
    }, (FADE * 1000) / steps);
  };

  const stop = useCallback(() => {
    st.current.current = null; st.current.fading = false;
    try { player.current?.stopVideo(); } catch { /* not ready */ }
    setCurrent(null); setPlaying(false); setTime({ at: 0, of: 0 });
  }, []);

  const start = useCallback((i: number) => {
    const s = songs[i];
    if (!s?.file && !s?.youtube) return;
    // Quiet whichever player had the last song before handing over.
    try { yt.current?.stopVideo?.(); } catch { /* not ready */ }
    tape.current?.pause();
    st.current.current = i; st.current.part = 0; st.current.fading = false;
    setCurrent(i); setTime({ at: 0, of: 0 });
    if (s.file) {
      local.current ??= tape.current && localPlayer(tape.current);
      player.current = local.current;
    } else {
      if (!st.current.ready) { st.current.queued = i; return; }
      player.current = yt.current;
    }
    // A song that starts partway through eases in instead of cutting in.
    st.current.easeIn = partsOf(s)[0].from > 0;
    player.current.setVolume(st.current.easeIn ? 0 : 100);
    player.current.loadVideoById({ videoId: s.file || s.youtube, startSeconds: partsOf(s)[0].from });
  }, [songs]);

  // What either player reports: 1 playing, 2 paused, 0 finished.
  const onState = useCallback((code: number) => {
    if (code === 1) {
      setPlaying(true);
      if (st.current.easeIn) { st.current.easeIn = false; fade(100); }
    }
    if (code === 2) setPlaying(false);
    if (code === 0) { // finished: on to the next song, or stop after the last
      const n = (st.current.current ?? 0) + 1;
      if (n < songs.length) start(n); else stop();
    }
  }, [songs.length, start, stop]);

  // Build the hidden player once this page is close, so the first tap can play at once.
  useEffect(() => {
    if (!near || !needsYouTube || yt.current) return;
    let dead = false;
    loadApi().then(() => {
      if (dead || !host.current || yt.current) return;
      yt.current = new window.YT.Player(host.current, {
        width: 200, height: 200,
        host: "https://www.youtube-nocookie.com",
        playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1 },
        events: {
          onReady: () => {
            st.current.ready = true;
            if (st.current.queued !== null) { const q = st.current.queued; st.current.queued = null; start(q); }
          },
          onStateChange: (e: any) => onState(e.data),
        },
      });
    });
    return () => { dead = true; };
  }, [near, needsYouTube, start, onState]);

  // Leaving the page stops the music.
  useEffect(() => { if (!active && st.current.current !== null) stop(); }, [active, stop]);

  // Follow the song: move the progress bar, and fade between its parts.
  useEffect(() => {
    if (current === null) return;
    const id = window.setInterval(() => {
      const p = player.current, s = st.current, song = songs[current];
      if (!p?.getCurrentTime || s.current !== current) return;
      const parts = partsOf(song), part = parts[s.part];
      const t = p.getCurrentTime() || 0, dur = p.getDuration() || 0;
      const endOf = (q: { from: number; to?: number }) => q.to ?? dur;
      // Time shown counts only the stretches that actually play.
      const before = parts.slice(0, s.part).reduce((a, q) => a + (endOf(q) - q.from), 0);
      const total = parts.reduce((a, q) => a + Math.max(0, endOf(q) - q.from), 0);
      if (dur) setTime({ at: Math.max(0, before + t - part.from), of: total });

      if (part.to != null && !s.fading && t >= part.to - FADE) {
        s.fading = true;
        const next = parts[s.part + 1];
        fade(0, () => {
          if (st.current.current !== current) return;
          if (!next) { const n = current + 1; if (n < songs.length) start(n); else stop(); return; }
          s.part++;
          p.seekTo(next.from, true);
          fade(100, () => { s.fading = false; });
        });
      }
    }, 200);
    return () => clearInterval(id);
  }, [current, songs, start, stop]);

  const tapRow = (i: number) => {
    if (current !== i) return start(i);
    if (playing) player.current?.pauseVideo(); else player.current?.playVideo();
  };
  const tapMain = () => {
    if (current === null) return start(0);
    if (playing) player.current?.pauseVideo(); else player.current?.playVideo();
  };

  return (
    <div className="pl">
      <div className="pl-hidden" aria-hidden="true"><div ref={host} /></div>
      <audio ref={tape} preload="none" playsInline onPlaying={() => onState(1)} onPause={(e) => { if (!e.currentTarget.ended) onState(2); }} onEnded={() => onState(0)} />

      <div className="pl-cover" aria-hidden="true">
        <span className="pl-s">S</span>
        <span className="pl-tag">Our songs</span>
      </div>

      <h2 className="pl-title"><span className="vh">S is for </span>Songs</h2>
      <p className="pl-meta"><b>Angie &amp; Justin</b> · {songs.length} songs</p>
      {caption && <p className="pl-caption">{caption}</p>}

      <div className="pl-actions">
        <svg className="pl-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.500-4.600-9.600-9.300C.900 8.200 3 4.500 6.600 4.500c2.100 0 3.800 1.100 5.400 3.200 1.600-2.100 3.300-3.200 5.400-3.200 3.600 0 5.700 3.700 4.200 7.200C19.500 16.400 12 21 12 21z" fill="currentColor" /></svg>
        <button className="pl-play" type="button" aria-label={playing ? "Pause" : "Play"} onClick={tapMain}>
          {playing
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z" fill="currentColor" /></svg>}
        </button>
      </div>

      <ol className="pl-list">
        {songs.map((s, i) => {
          const on = current === i;
          return (
            <li key={i} className={on ? "on" : ""}>
              <button className="pl-row" type="button" disabled={!s.file && !s.youtube} aria-pressed={on && playing} onClick={() => tapRow(i)}>
                <span className="pl-n" aria-hidden="true">
                  {on ? <span className={`pl-eq${playing ? "" : " held"}`}><i /><i /><i /></span> : i + 1}
                </span>
                <span className="pl-text">
                  <span className="pl-song">{s.title}</span>
                  <span className="pl-artist">{s.artist}</span>
                  {s.note && <span className="pl-note">{s.note}</span>}
                  {on && (
                    <span className="pl-prog">
                      <span className="pl-bar"><i style={{ width: `${time.of ? Math.min(100, (time.at / time.of) * 100) : 0}%` }} /></span>
                      <span className="pl-time">{clock(time.at)}{time.of ? ` / ${clock(time.of)}` : ""}</span>
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
