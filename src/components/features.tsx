import { useEffect, useState } from "react";
import { CALL, JOKES, LETTER, REUNION } from "../content";
import { Draft, Loop } from "./bits";

export function Call({ active }: { active: boolean }) {
  const { her, him, kids } = CALL;
  const [secs, setSecs] = useState(0);
  const [flipped, setFlipped] = useState(false);   // her camera turned around to the kids
  const [everFlipped, setEverFlipped] = useState(false);
  useEffect(() => {
    if (!active) { setFlipped(false); return; }
    setSecs(0);
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const media = (m: { video: string; poster: string }, on: boolean) =>
    m.video ? <Loop src={m.video} poster={m.poster || undefined} active={on} />
    : m.poster ? <img src={m.poster} alt="" />
    : null;
  const herMedia = media(her, active && !flipped);
  const himMedia = media(him, active);
  const kidsMedia = kids ? media(kids, active && flipped) : null;
  return (
    <>
      <div className="phone" role="group" aria-label={`A video call with ${her.name} in ${her.place} and ${him.name} in ${him.place}`}>
        <div className={`screen${flipped ? " kids" : ""}`}>
          <div className={`flipper${flipped ? " flipped" : ""}`}>
            <div className="face">{herMedia ?? <div className="who"><div className="avatar">{her.name[0]}</div></div>}</div>
            {kidsMedia && <div className="face back">{kidsMedia}</div>}
          </div>
          <div className="calltop"><b>{flipped && kids ? kids.name : her.name}</b><span className="timer">{mm}:{ss}</span></div>
          <span className="place">{her.place}</span>
          <div className="pip">{himMedia ?? him.name[0]}<small>{him.place}</small></div>
          <div className="controls">
            <i />
            {kidsMedia && (
              <button
                className={`flip${everFlipped ? "" : " nudge"}`} type="button"
                aria-label={flipped ? `Turn the camera back to ${her.name}` : "Turn the camera around"}
                aria-pressed={flipped}
                onClick={() => { setFlipped((f) => !f); setEverFlipped(true); }}
              >
                {!everFlipped && <span className="flip-tip">Turn camera around</span>}
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8.500A2.500 2.500 0 0 1 5.500 6h1.700l1.300-2h7l1.300 2h1.700A2.500 2.500 0 0 1 21 8.500v8A2.500 2.500 0 0 1 18.500 19h-13A2.500 2.500 0 0 1 3 16.500z" />
                  <path d="M9 12.500a3 3 0 0 1 5.200-2M15 12.500a3 3 0 0 1-5.200 2" />
                  <path d="M14.300 8.700v1.900h-1.900M9.700 16.300v-1.900h1.900" />
                </svg>
              </button>
            )}
            <i className="end" />
          </div>
        </div>
      </div>
      {!(herMedia && himMedia) && <Draft>the two animated cartoon clips go here, {her.name} full screen and you in the corner.</Draft>}
    </>
  );
}

export function PlacesMap() {
  const X = ({ cx, cy }: { cx: number; cy: number }) => (
    <path d={`M${cx - 6} ${cy - 6}l12 12M${cx + 6} ${cy - 6}l-12 12`} stroke="#9e1b32" strokeWidth="3.2" strokeLinecap="round" />
  );
  const grid = [];
  for (let i = 40; i < 320; i += 40) grid.push(<path key={`v${i}`} d={`M${i} 0v300`} />);
  for (let i = 40; i < 300; i += 40) grid.push(<path key={`h${i}`} d={`M0 ${i}h320`} />);
  return (
    <svg className="map" viewBox="0 0 320 300" role="img" aria-label="A map marking Wagner Cove, Brooklyn, Miami, Usaquén and Paris">
      <g stroke="#1d1b18" strokeOpacity=".14" strokeWidth="1" fill="none">{grid}</g>
      <path d="M118 92L92 172 128 258" fill="none" stroke="#1d1b18" strokeWidth="1.6" strokeDasharray="2 6" strokeLinecap="round" />
      <path d="M118 92Q190 30 262 58" fill="none" stroke="#1d1b18" strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="2 6" strokeLinecap="round" />
      <X cx={110} cy={84} /><X cx={128} cy={102} /><X cx={92} cy={172} /><X cx={128} cy={258} /><X cx={262} cy={58} />
      <text x="98" y="80" textAnchor="end">Wagner Cove</text>
      <text x="142" y="108">Brooklyn</text>
      <text x="80" y="176" textAnchor="end">Miami</text>
      <text x="142" y="262">Usaquén</text>
      <text x="262" y="82" textAnchor="middle">Paris</text>
      <text className="soon" x="262" y="96" textAnchor="middle">coming soon</text>
      <g transform="translate(286 262)" stroke="#1d1b18" strokeWidth="1.6" fill="none"><path d="M0 14V-14M-5 -8L0 -14 5 -8" /></g>
      <text x="286" y="290" textAnchor="middle">N</text>
    </svg>
  );
}

export function Jokes() {
  if (!JOKES.length) return <Draft>our jokes go here, one per line.</Draft>;
  return <ul className="jokes">{JOKES.map((j, i) => <li key={i}>{j}</li>)}</ul>;
}

export function Letter() {
  return (
    <div className="letter">
      <p className="salute">Angie,</p>
      {LETTER.length
        ? LETTER.map((p, i) => <p key={i}>{p}</p>)
        : <Draft>your letter goes here. This page has room for as many paragraphs as you want.</Draft>}
      <p className="sign">Yours,<br />Justin</p>
    </div>
  );
}

export function Zero() {
  let count = <Draft>add a reunion date and a countdown of days appears here.</Draft>;
  if (REUNION) {
    const days = Math.ceil((new Date(REUNION + "T00:00:00").getTime() - Date.now()) / 86400000);
    count = <p className="count">{days > 0 ? `${days} ${days === 1 ? "day" : "days"} until zero` : "Zero. You're here."}</p>;
  }
  return (
    <>
      {count}
      <p className="signoff">From A to Z, yours.<br />Justin</p>
    </>
  );
}
