import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate } from "d3-geo";
import { feature } from "topojson-client";
import land110 from "world-atlas/land-110m.json";
import { PLACES, ROUTES, type Place } from "../content";

/**
 * X: a hand-inked globe that turns to our side of the world, with an X on each
 * place that is ours. Once it settles, a snapshot pops up beside one X after
 * another, so every picture gets its turn without her having to hunt for it.
 * Tap an X to jump there, tap the snapshot to see it big.
 */
const SIZE = 360, R = 168;
const HOME: [number, number] = [52, -27];            // the turn that shows New York, Miami, Colombia and Paris together
const HOLD = 3600;                                   // how long each snapshot stays up, in ms
const land = feature(land110, land110.objects.land);

// Every spot in one line, in the order the snapshots appear.
const SHOTS = PLACES.flatMap((pl) => pl.spots.map((s) => ({ ...s, place: pl })));

export function Globe({ active }: { active: boolean }) {
  const [turn, setTurn] = useState<[number, number]>(HOME);
  const [at, setAt] = useState(0);        // which snapshot is up
  const [big, setBig] = useState(false);  // the snapshot opened full size
  const [nudge, setNudge] = useState(0);  // restarts the timer after a tap

  // Spin in from the far side each time the page arrives.
  useEffect(() => {
    if (!active) { setBig(false); setAt(0); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTurn(HOME); return; }
    let raf = 0, t0 = 0;
    const from: [number, number] = [HOME[0] + 150, HOME[1] + 18];
    const step = (now: number) => {
      if (!t0) t0 = now;
      const u = Math.min(1, (now - t0) / 2200), e = 1 - Math.pow(1 - u, 3);
      setTurn([from[0] + (HOME[0] - from[0]) * e, from[1] + (HOME[1] - from[1]) * e]);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const { path, project, visible } = useMemo(() => {
    const projection = geoOrthographic().scale(R).translate([SIZE / 2, SIZE / 2]).rotate([turn[0], turn[1]]).clipAngle(90);
    const p = geoPath(projection);
    return {
      path: p,
      project: (lon: number, lat: number) => projection([lon, lat]) as [number, number],
      // Is this point on the side of the globe facing us?
      visible: (lon: number, lat: number) => p({ type: "Point", coordinates: [lon, lat] }) !== null,
    };
  }, [turn]);

  const settled = turn[0] === HOME[0];
  const playing = active && settled;

  // One snapshot after another, for as long as the page is open and nothing is opened big.
  useEffect(() => {
    if (!playing || big || SHOTS.length < 2) return;
    const t = window.setInterval(() => setAt((i) => (i + 1) % SHOTS.length), HOLD);
    return () => clearInterval(t);
  }, [playing, big, nudge]);

  // Have the pictures ready before their turn comes.
  useEffect(() => {
    if (active) for (const s of SHOTS) if (s.image) new Image().src = s.image;
  }, [active]);

  const arc = (a: Place, b: Place) => {
    const f = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
    return path({ type: "LineString", coordinates: Array.from({ length: 33 }, (_, i) => f(i / 32)) }) ?? "";
  };
  const byId = (id: string) => PLACES.find((p) => p.id === id)!;

  const shot = SHOTS[at];
  // Tap an X: go to that place's first spot, or on to its next one if it is already up.
  const pick = (pl: Place) => {
    const first = SHOTS.findIndex((s) => s.place === pl);
    const next = shot.place === pl ? first + ((at - first + 1) % pl.spots.length) : first;
    setAt(next); setNudge((n) => n + 1);
  };
  const [px, py] = project(shot.place.lon, shot.place.lat);
  // The snapshot sits out over the ocean, clear of the other names: beside an X on
  // the left half of the globe, underneath one on the right half.
  const side = px < SIZE / 2 ? "east" : "south";

  return (
    <div className="globe-wrap">
      <div className="globe-box">
        <svg className="globe" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="A globe with an X on each of our places">
          <defs>
            <radialGradient id="g-sea" cx="38%" cy="32%" r="75%">
              <stop offset="0" stopColor="#f3f8fa" /><stop offset="0.7" stopColor="#dbe9ee" /><stop offset="1" stopColor="#bfd4dc" />
            </radialGradient>
            <radialGradient id="g-shade" cx="35%" cy="30%" r="80%">
              <stop offset="0.55" stopColor="#1d1b18" stopOpacity="0" /><stop offset="1" stopColor="#1d1b18" stopOpacity=".2" />
            </radialGradient>
          </defs>
          <circle cx={SIZE / 2} cy={SIZE / 2 + 7} r={R} fill="#1d1b18" opacity=".1" />
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="url(#g-sea)" />
          <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#1d1b18" strokeOpacity=".09" strokeWidth=".6" />
          <path d={path(land) ?? ""} fill="#f7f1e3" stroke="#3a352d" strokeWidth=".9" strokeLinejoin="round" />
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="url(#g-shade)" pointerEvents="none" />
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#3a352d" strokeWidth="1.2" />

          {/* The journeys between them */}
          {settled && ROUTES.map(([a, b], i) => (
            <path key={i} className={`route${byId(b).soon ? " soon" : ""}`} d={arc(byId(a), byId(b))} pathLength={1} style={{ animationDelay: `${0.25 + i * 0.35}s` }} />
          ))}

          {/* An X on every place */}
          {PLACES.map((pl) => {
            if (!visible(pl.lon, pl.lat)) return null;
            const [x, y] = project(pl.lon, pl.lat);
            const left = pl.label === "left";
            return (
              <g key={pl.id} className={`pin${playing && shot.place === pl ? " on" : ""}${settled ? " ready" : ""}`} transform={`translate(${x} ${y})`}
                 role="button" tabIndex={0} aria-label={`${pl.name}: ${pl.spots.length} ${pl.spots.length === 1 ? "place" : "places"}`}
                 onClick={() => pick(pl)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(pl); } }}>
                <circle className="pin-hit" r="22" />
                <circle className="pin-pulse" r="9" />
                <path className="pin-x" d="M-6,-6 L6,6 M6,-6 L-6,6" />
                <text x={left ? -12 : 12} y="4" textAnchor={left ? "end" : "start"}>{pl.name}</text>
                {pl.soon && <text className="pin-soon" x={left ? -12 : 12} y="16" textAnchor={left ? "end" : "start"}>soon</text>}
              </g>
            );
          })}
        </svg>

        {/* The snapshot for the spot whose turn it is, pinned beside its X */}
        {playing && <i key={`tail${at}`} className={`snap-tail ${side}`} style={{ "--px": `${(px / SIZE) * 100}%`, "--py": `${(py / SIZE) * 100}%` } as CSSProperties} />}
        {playing && (
          <button key={at} type="button" className={`snap ${side}${at % 2 ? " tilt" : ""}`}
            style={{ "--px": `${(px / SIZE) * 100}%`, "--py": `${(py / SIZE) * 100}%` } as CSSProperties}
            aria-label={`${shot.title}, ${shot.place.name}. ${shot.line} See the picture bigger.`} onClick={() => setBig(true)}>
            <span className="snap-pic">
              {shot.image && <img src={shot.image} alt="" />}
              <svg className="snap-zoom" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
              </svg>
            </span>
            <span className="snap-title">{shot.title}</span>
          </button>
        )}
      </div>

      {/* What the snapshot is, and where we are in the set */}
      <div className={`snap-now${playing ? " on" : ""}`}>
        <p key={at} className="snap-line" aria-live="polite">{shot.line}</p>
        <div className="snap-dots" aria-hidden="true">
          {SHOTS.map((s, i) => <i key={i} className={`${i === at ? "on" : ""}${i && s.place !== SHOTS[i - 1].place ? " gap" : ""}`} />)}
        </div>
        <p className="snap-hint">Tap a photo to see it bigger</p>
      </div>

      {/* A picture opened big. Tap anywhere to put it away. */}
      {big && createPortal(
        <div className="place-big" role="dialog" aria-label={shot.title} onClick={() => setBig(false)}>
          {shot.image && <img src={shot.image} alt={shot.title} />}
          <p><b>{shot.title}</b>{shot.line}</p>
        </div>,
        document.body,
      )}
    </div>
  );
}
