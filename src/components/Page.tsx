import type { CSSProperties } from "react";
import { DRAFT, type PageData } from "../content";
import { Draft, Loop } from "./bits";
import { GemBurst } from "./GemBurst";
import { KingdomHeart } from "./KingdomHeart";
import { ObleaGame } from "./ObleaGame";
import { CrossLight } from "./CrossLight";
import { Call, Jokes, Letter, PlacesMap, Zero } from "./features";
import { Playlist } from "./Playlist";

// "the *B*inc" -> the B set apart as its own little initial.
const marked = (text: string) =>
  text.split("*").map((bit, i) => (i % 2 ? <b key={i} className="hl">{bit}</b> : bit));

interface Props {
  page: PageData;
  active: boolean; // this page is the one on screen
  near: boolean;   // on screen or one swipe away: load its media
}

export function Page({ page: p, active, near }: Props) {
  const bg = p.bg && (p.bg.image || p.bg.video) ? p.bg : null;
  const pos = bg?.position ? { objectPosition: bg.position } : undefined;
  // The two stones: emerald green and ruby red.
  const fxHue = p.feature === "gem-emerald" ? 152 : p.feature === "gem-ruby" ? 348 : null;
  const cross = p.feature === "cross";
  const burst = fxHue !== null;
  const wantsNote = p.note === undefined && !["letter", "zero", "jokes"].includes(p.feature ?? "");

  // S is its own screen: a playlist in a music app.
  if (p.feature === "songs") {
    return (
      <section className={`page has-bg has-player${active ? " active" : ""}`} id={`letter-${p.l.toLowerCase()}`}>
        <div className="bg pl-bg" aria-hidden="true" />
        <div className="scroll"><div className="inner"><Playlist active={active} near={near} caption={p.caption} /></div></div>
      </section>
    );
  }

  return (
    <section
      className={`page${bg || burst || cross ? " has-bg" : ""}${burst || cross ? " has-fx" : ""}${cross ? " has-cross" : ""}${p.feature === "kingdom" ? " has-art slow" : p.feature === "obleas" || p.feature === "call" || p.art ? " has-art" : ""}${active ? " active" : ""}`}
      id={`letter-${p.l.toLowerCase()}`}
      style={{ "--mark": `var(--${p.mark})`, ...(burst ? { "--fx-hue": fxHue } : {}), ...(p.art?.tuck ? { "--tuck": p.art.tuck } : {}), ...(p.art?.height ? { "--art-h": p.art.height } : {}) } as CSSProperties}
    >
      {burst && <div className="bg" aria-hidden="true">{near && <GemBurst active={active} hue={fxHue!} />}</div>}
      {cross && <div className="bg" aria-hidden="true">{near && <CrossLight active={active} />}</div>}
      {bg && (
        <>
          <div className="bg" aria-hidden="true">
            {near && (bg.video
              ? <Loop src={bg.video} poster={bg.poster || bg.image} active={active} style={pos} />
              : <img src={bg.image} alt="" decoding="async" style={pos} />)}
          </div>
          {bg.credit && <a className="credit" href={bg.creditUrl} target="_blank" rel="noopener">Photo: {bg.credit}</a>}
        </>
      )}
      <div className="scroll">
        <div className="inner">
          {p.art && (
            <figure className={`art${p.art.whole ? " whole" : ""}`}>
              <img src={p.art.image} alt={p.art.alt} decoding="async" style={{ objectPosition: p.art.position, transform: p.art.nudge ? `translateX(${p.art.nudge})` : undefined }} />
            </figure>
          )}
          {p.feature === "call" && <Call active={active} />}
          {p.feature === "kingdom" && <KingdomHeart />}
          {p.feature === "obleas" && <ObleaGame />}
          <div className="glyph-row">
            <div className="glyph" aria-hidden="true">{p.l}</div>
          </div>
          <div className="word-row">
            <h2 className="word"><span className="vh">{p.l} is for </span>{p.word}</h2>
            {p.maybe && DRAFT && <span className="maybe">maybe</span>}
          </div>
          {p.also && <p className="also"><b>Also</b>{p.also[0]}, {p.also[1]}</p>}
          {p.feature === "zero" && <div className="zero">0<span>km</span></div>}
          {p.caption && <p className="caption">{marked(p.caption)}</p>}
          {p.note && <p className="note">{p.note}</p>}
          {p.feature === "map" && <PlacesMap />}
          {p.feature === "jokes" && <Jokes />}
          {p.feature === "letter" && <Letter />}
          {p.feature === "zero" && <Zero />}
          {wantsNote && <Draft>your longer note for {p.l} goes here.</Draft>}
          {p.bg?.todo && <Draft>background to add: {p.bg.todo}.</Draft>}
        </div>
      </div>
    </section>
  );
}
