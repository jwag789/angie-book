import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate } from "d3-geo";
import { feature } from "topojson-client";
import land110 from "world-atlas/land-110m.json";
import { PLACES, ROUTES, DRAFT, type Place } from "../content";
import { calm } from "./bits";

/**
 * X: a hand-inked globe that turns to our side of the world, with an X on each
 * place that is ours. Tap an X and a card slides up with the spots there, each
 * with room for a picture.
 */
const SIZE = 360, R = 168;
const HOME: [number, number] = [52, -27];            // the turn that shows New York, Miami, Colombia and Paris together
const land = feature(land110, land110.objects.land);

export function Globe({ active }: { active: boolean }) {
  const [turn, setTurn] = useState<[number, number]>(HOME);
  const [open, setOpen] = useState<Place | null>(null);
  const [big, setBig] = useState<{ image: string; title: string } | null>(null); // a picture opened full size

  // Spin in from the far side each time the page arrives.
  useEffect(() => {
    if (!active) { setOpen(null); setBig(null); return; }
    if (calm()) { setTurn(HOME); return; }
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
  const arc = (a: Place, b: Place) => {
    const f = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
    return path({ type: "LineString", coordinates: Array.from({ length: 33 }, (_, i) => f(i / 32)) }) ?? "";
  };
  const byId = (id: string) => PLACES.find((p) => p.id === id)!;

  return (
    <div className="globe-wrap">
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
            <g key={pl.id} className={`pin${open?.id === pl.id ? " on" : ""}${settled ? " ready" : ""}`} transform={`translate(${x} ${y})`}
               role="button" tabIndex={0} aria-label={`${pl.name}: ${pl.spots.length} ${pl.spots.length === 1 ? "place" : "places"}`}
               onClick={() => setOpen(pl)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(pl); } }}>
              <circle className="pin-hit" r="22" />
              <circle className="pin-pulse" r="9" />
              <path className="pin-x" d="M-6,-6 L6,6 M6,-6 L-6,6" />
              <text x={left ? -12 : 12} y="4" textAnchor={left ? "end" : "start"}>{pl.name}</text>
              {pl.soon && <text className="pin-soon" x={left ? -12 : 12} y="16" textAnchor={left ? "end" : "start"}>soon</text>}
            </g>
          );
        })}
      </svg>

      {/* The card for the place that was tapped */}
      <div className={`place-card${open ? " open" : ""}`} aria-hidden={!open}>
        {open && (
          <>
            <button type="button" className="place-close" aria-label="Close" onClick={() => setOpen(null)}>×</button>
            <p className="place-name">{open.name}</p>
            <ul className="place-spots">
              {open.spots.map((s, i) => (
                <li key={i}>
                  {s.image ? (
                    <button type="button" className="place-pic" aria-label={`${s.title}: see the picture bigger`} onClick={() => setBig({ image: s.image!, title: s.title })}>
                      <img src={s.image} alt="" loading="lazy" />
                    </button>
                  ) : (
                    <div className="place-pic"><span>{DRAFT ? "picture to come" : ""}</span></div>
                  )}
                  <p className="spot-title">{s.title}</p>
                  <p className="spot-line">{s.line}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* A picture opened big. Tap anywhere to put it away. */}
      {big && createPortal(
        <div className="place-big" role="dialog" aria-label={big.title} onClick={() => setBig(null)}>
          <img src={big.image} alt={big.title} />
          <p>{big.title}</p>
        </div>,
        document.body,
      )}
    </div>
  );
}
