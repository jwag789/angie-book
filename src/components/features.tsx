import { useEffect, useState, type CSSProperties } from "react";
import { BEE, CALL, GRACIAS, JOKES, LETTER, LETTER_OPEN, LETTER_SIGN, QUIZ, QUIZ_END, REUNION, SIGNOFF } from "../content";
import { Draft, Loop, calm } from "./bits";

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

/** L: our jokes as a message thread. Tap a bubble and it gets a laugh. */
export function Jokes() {
  const [ha, setHa] = useState<Record<number, number>>({});
  if (!JOKES.length) return <Draft>our jokes go here, one per line.</Draft>;
  return (
    <div className="thread">
      <p className="thread-day">Us · always</p>
      {JOKES.map((j, i) => (
        <button key={i} type="button" className={`bubble ${i % 2 ? "me" : "you"}${ha[i] ? " laughed" : ""}`}
          style={{ "--i": i } as CSSProperties} onClick={() => setHa((h) => ({ ...h, [i]: (h[i] ?? 0) + 1 }))}>
          {j}
          {ha[i] ? <span key={ha[i]} className="tapback" aria-label="Ha ha">😂</span> : null}
        </button>
      ))}
      <p className="thread-hint">tap one for a laugh</p>
    </div>
  );
}

export function Letter() {
  return (
    <div className="letter">
      <p className="salute">{LETTER_OPEN}</p>
      {LETTER.length
        ? LETTER.map((p, i) => <p key={i}>{p}</p>)
        : <Draft>your letter goes here. This page has room for as many paragraphs as you want.</Draft>}
      <p className="sign">{LETTER_SIGN.map((l, i) => <span key={i}>{l}</span>)}</p>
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
      <p className="signoff">{SIGNOFF}</p>
    </>
  );
}

/** G: a stack of thank-you notes. Tap the top one and it slips to the back. */
export function Thanks() {
  const [top, setTop] = useState(0);
  const [going, setGoing] = useState(false);
  if (!GRACIAS.length) return <Draft>your thank-yous go here, one per line.</Draft>;
  const n = GRACIAS.length;
  const next = () => {
    if (going) return;
    setGoing(true);
    window.setTimeout(() => { setTop((t) => (t + 1) % n); setGoing(false); }, 380);
  };
  return (
    <div className="deck-wrap">
      <button type="button" className="deck" onClick={next} aria-label="Next thank-you">
        {[2, 1, 0].map((d) => {
          const i = (top + d) % n;
          if (d >= n) return null;
          return (
            <span key={i} className={`card-note d${d}${d === 0 && going ? " going" : ""}`}>
              <span className="note-stamp" aria-hidden="true">♥</span>
              <span className="note-head">Gracias</span>
              <span className="note-line">{GRACIAS[i]}</span>
              <span className="note-n">{i + 1} / {n}</span>
            </span>
          );
        })}
      </button>
      <div className="deck-dots" aria-hidden="true">{GRACIAS.map((_, i) => <i key={i} className={i === top ? "on" : ""} />)}</div>
      <p className="deck-hint">tap the note</p>
    </div>
  );
}

/** Q: a little quiz about us. A wrong answer shakes; the right one shows a line and moves on. */
export function Question() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  if (!QUIZ.length) return <Draft>the questions go here.</Draft>;
  const done = at >= QUIZ.length;
  const q = QUIZ[Math.min(at, QUIZ.length - 1)];
  const right = (i: number) => q.answer < 0 || q.answer === i;
  const choose = (i: number) => {
    if (picked !== null) return;
    if (right(i)) setPicked(i);
    else setWrong((w) => [...w, i]);
  };
  const go = () => { setAt((a) => a + 1); setPicked(null); setWrong([]); };
  const again = () => { setAt(0); setPicked(null); setWrong([]); };

  return (
    <div className="quiz">
      <div className="quiz-bar" aria-hidden="true">{QUIZ.map((_, i) => <i key={i} className={i < at || (i === at && picked !== null) ? "on" : ""} />)}</div>
      {done ? (
        <div className="quiz-card end" key="end">
          <span className="quiz-hearts" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--x": `${(i - 4) * 1.6}rem`, "--d": `${(i % 3) * 0.14}s` } as CSSProperties}>♥</i>)}</span>
          <p className="quiz-score">{QUIZ.length} / {QUIZ.length}</p>
          <p className="quiz-q">{QUIZ_END.title}</p>
          <p className="quiz-after">{QUIZ_END.line}</p>
          <button type="button" className="quiz-next" onClick={again}>Play again</button>
        </div>
      ) : (
        <div className="quiz-card" key={at}>
          <p className="quiz-n">Question {at + 1} of {QUIZ.length}</p>
          <p className="quiz-q">{q.q}</p>
          <div className="quiz-opts">
            {q.options.map((o, i) => (
              <button key={i} type="button" disabled={picked !== null && picked !== i}
                className={`quiz-opt${picked === i ? " right" : ""}${wrong.includes(i) ? " wrong" : ""}`} onClick={() => choose(i)}>
                <b>{"ABC"[i]}</b>{o}
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className="quiz-reveal">
              <p className="quiz-after">{q.after}</p>
              <button type="button" className="quiz-next" onClick={go}>{at + 1 < QUIZ.length ? "Next" : "Finish"}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * H: the grumpy bee waiter. He buzzes in with the bill, hovers over the two bears,
 * crosses from one side to the other and grumbles a new line each time. Tap him
 * and he loses his temper and says the next one right away.
 */
export function Bee({ active }: { active: boolean }) {
  const [here, setHere] = useState(false);   // he has flown in
  const [side, setSide] = useState(0);       // 0: left of the bears, 1: right
  const [line, setLine] = useState(-1);      // which grumble is showing, -1 for none yet
  const [talking, setTalking] = useState(false);
  const [mad, setMad] = useState(0);
  const [poke, setPoke] = useState(0);       // restarts his rounds after a tap

  useEffect(() => {
    if (!active) { setHere(false); setSide(0); setLine(-1); setTalking(false); return; }
    setHere(true);
    if (calm()) { setLine(0); setTalking(true); return; }
    const timers: number[] = [];
    const say = () => { setLine((l) => (l + 1) % BEE.length); setTalking(true); timers.push(window.setTimeout(() => setTalking(false), 3200)); };
    if (!poke) timers.push(window.setTimeout(say, 1300));
    const round = window.setInterval(() => { setTalking(false); setSide((s) => 1 - s); timers.push(window.setTimeout(say, 1500)); }, 6200);
    return () => { timers.forEach(clearTimeout); clearInterval(round); };
  }, [active, poke]);

  const tap = () => {
    setMad((m) => m + 1);
    setLine((l) => (l + 1) % BEE.length);
    setTalking(true);
    setPoke((p) => p + 1);
  };

  return (
    <div className={`bee${here ? " here" : ""}${side ? " right" : ""}`}>
      <button type="button" className="bee-body" onClick={tap} aria-label="The bee waiter. Tap him.">
        <span key={mad} className={`bee-buzz${mad ? " mad" : ""}`}><img src="media/honey-bee.webp" alt="" draggable={false} /></span>
      </button>
      {line >= 0 && <p key={line} className={`bee-says${talking ? " on" : ""}`} aria-live="polite">{BEE[line]}</p>}
    </div>
  );
}
