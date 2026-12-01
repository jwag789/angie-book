import { useRef, type CSSProperties } from "react";
import { VERSES, type PageData } from "../content";
import { Draft, Loop, useFit } from "./bits";
import { GemBurst } from "./GemBurst";
import { KingdomHeart } from "./KingdomHeart";
import { ObleaGame } from "./ObleaGame";
import { CrossLight } from "./CrossLight";
import { Bee, Call, Jokes, Letter, Question, Thanks, Zero } from "./features";
import { Globe } from "./Globe";
import { Playlist } from "./Playlist";
import { KidsTV, ThreeBlocks } from "./ThreeWords";

// "the *B*inc" -> the B set apart as its own little initial.
const marked = (text: string) =>
  text.split("*").map((bit, i) => (i % 2 ? <b key={i} className="hl">{bit}</b> : bit));

interface Props {
  page: PageData;
  active: boolean; // this page is the one on screen
  near: boolean;   // on screen or one swipe away: load its media
}

export function Page({ page: p, active, near }: Props) {
  const el = useRef<HTMLElement>(null);
  useFit(el);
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
      <section ref={el} className={`page has-bg has-player${active ? " active" : ""}`} id={`letter-${p.l.toLowerCase()}`}>
        <div className="leaf">
          <div className="bg pl-bg" aria-hidden="true" />
          <div className="scroll"><div className="inner"><Playlist active={active} near={near} caption={p.caption} /></div></div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={el}
      className={`page${bg || burst || cross ? " has-bg" : ""}${burst || cross ? " has-fx" : ""}${cross ? " has-cross" : ""}${p.feature === "kingdom" ? " has-art slow" : p.feature === "obleas" || p.feature === "call" || p.feature === "three" || p.feature === "map" || p.art ? " has-art" : ""}${bg?.text === "top" ? " text-top" : ""}${p.feature ? ` is-${p.feature}` : ""}${active ? " active" : ""}`}
      id={`letter-${p.l.toLowerCase()}`}
      style={{ "--mark": `var(--${p.mark})`, ...(burst ? { "--fx-hue": fxHue } : {}), ...(p.art?.tuck ? { "--tuck": p.art.tuck } : {}), ...(p.art?.height ? { "--art-h": p.art.height } : {}) } as CSSProperties}
    >
      <div className="leaf">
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
          {bg.stamp && <div className="stamp" aria-hidden="true"><b>{bg.stamp[0]}</b><span>{bg.stamp[1]}</span></div>}
        </>
      )}
      <div className="scroll">
        <div className="inner">
          {p.art && (
            <figure className={`art${p.art.whole ? " whole" : ""}`} role={p.art.video ? "img" : undefined} aria-label={p.art.video ? p.art.alt : undefined}>
              {/* The still is always there; a moving version plays on top of it once it is near. */}
              <img src={p.art.image} alt={p.art.video ? "" : p.art.alt} decoding="async" style={{ objectPosition: p.art.position, transform: p.art.nudge ? `translateX(${p.art.nudge})` : undefined }} />
              {p.art.video && near && <Loop src={p.art.video} active={active} style={{ objectPosition: p.art.position }} />}
              {p.art.bee && <Bee active={active} />}
            </figure>
          )}
          {p.feature === "map" && <Globe active={active} />}
          {p.feature === "three" && <KidsTV active={active} near={near} />}
          {p.feature === "call" && <Call active={active} />}
          {p.feature === "kingdom" && <KingdomHeart />}
          {p.feature === "obleas" && <ObleaGame />}
          {p.feature === "letter" ? (
            // Y: the page is a letter, so its initial is simply the first letter of the word.
            <div className="word-row">
              <h2 className="word initial" aria-label={`${p.l} is for ${p.word}`}><b aria-hidden="true">{p.word[0]}</b><span aria-hidden="true">{p.word.slice(1)}</span></h2>
            </div>
          ) : (
            <>
              <div className="glyph-row">
                <div className="glyph" aria-hidden="true">{p.l}</div>
              </div>
              <div className="word-row">
                <h2 className="word"><span className="vh">{p.l} is for </span>{p.word}</h2>
              </div>
            </>
          )}
          {p.also && <p className="also"><b>Also</b>{p.also[0]}, {p.also[1]}</p>}
          {p.feature === "zero" && <div className="zero">0<span>km</span></div>}
          {p.caption && <p className="caption">{marked(p.caption)}</p>}
          {p.note && <p className="note">{p.note}</p>}
          {cross && VERSES.map((v, i) => (
            <blockquote key={i} className="verse">
              <p>{v.text}</p>
              <cite>{v.from}</cite>
            </blockquote>
          ))}
          {p.feature === "three" && <ThreeBlocks active={active} />}
          {p.feature === "jokes" && <Jokes />}
          {p.feature === "thanks" && <Thanks />}
          {p.feature === "question" && <Question />}
          {p.feature === "letter" && <Letter />}
          {p.feature === "zero" && <Zero />}
          {wantsNote && <Draft>your longer note for {p.l} goes here.</Draft>}
          {p.bg?.todo && <Draft>background to add: {p.bg.todo}.</Draft>}
        </div>
      </div>
      </div>
    </section>
  );
}
