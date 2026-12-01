import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { COVER, PAGES, PAGE_TURN } from "./content";
import { Page } from "./components/Page";
import { calm, useFit } from "./components/bits";

const ids = ["cover", ...PAGES.map((p) => `letter-${p.l.toLowerCase()}`)];

export default function App() {
  const book = useRef<HTMLElement>(null);
  const cover = useRef<HTMLElement>(null);
  useFit(cover);
  const [at, setAt] = useState(0);
  const atRef = useRef(0);
  const last = ids.length - 1;

  // Jump straight to a page, with no animation.
  const jump = useCallback((i: number) => {
    const el = book.current;
    if (el) el.scrollLeft = Math.max(0, Math.min(last, i)) * el.clientWidth;
  }, [last]);

  // Book mode: one swipe, one page turn, always the same turn. The page on top
  // hinges on its left edge while the other lies flat underneath. Nothing follows
  // the finger, so a turn can't stall halfway or carry on past one page.
  const turn = useRef({ busy: false, queued: 0 });
  const flip = useCallback((to: number) => {
    const el = book.current;
    if (!el) return;
    const from = atRef.current, t = turn.current;
    to = Math.max(0, Math.min(last, to));
    if (to === from) return;
    if (t.busy) { t.queued = Math.sign(to - from); return; }
    const w = el.clientWidth, fwd = to > from;
    const pages = el.children as HTMLCollectionOf<HTMLElement>;
    // Going forward the page we are on lifts away; going back the earlier page folds down over it.
    const top = pages[fwd ? from : to], under = pages[fwd ? to : from];
    const a = top.firstElementChild as HTMLElement, b = under.firstElementChild as HTMLElement;
    const shift = (to - from) * w;                       // how far the other page is from the screen
    const lay = fwd ? "" : `translateX(${-shift}px) `;   // bring the folding page over the screen
    t.busy = true;
    top.style.zIndex = "3"; under.style.zIndex = "2";
    if (fwd) b.style.transform = `translateX(${-shift}px)`;
    a.classList.add("lifting"); b.classList.add("below");
    const flat = `${lay}perspective(${w * 3}px) rotateY(0deg)`, up = `${lay}perspective(${w * 3}px) rotateY(-91deg)`;
    const opts = { duration: 560, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" as const };
    const anims = [
      a.animate({ transform: fwd ? [flat, up] : [up, flat] }, opts),
      a.animate({ opacity: fwd ? [0, 1] : [1, 0] }, { ...opts, pseudoElement: "::after" }),
      b.animate({ opacity: fwd ? [1, 0] : [0, 1] }, { ...opts, pseudoElement: "::after" }),
    ];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.scrollLeft = to * el.clientWidth;
      anims.forEach((x) => x.cancel());
      top.style.zIndex = ""; under.style.zIndex = ""; b.style.transform = "";
      a.classList.remove("lifting"); b.classList.remove("below");
      atRef.current = to; setAt(to);
      history.replaceState(null, "", to === 0 ? location.pathname + location.search : `#${ids[to]}`);
      t.busy = false;
      if (t.queued) { const q = t.queued; t.queued = 0; flip(to + q); }
    };
    anims[0].finished.then(finish, finish);
    window.setTimeout(finish, opts.duration + 250);       // in case the animation never reports back
  }, [last]);

  const turning = PAGE_TURN && !calm();
  const go = useCallback((i: number, smooth = true) => {
    const el = book.current;
    if (!el) return;
    i = Math.max(0, Math.min(last, i));
    if (!smooth || calm()) return jump(i);
    if (PAGE_TURN) return flip(i);
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }, [last, jump, flip]);

  useEffect(() => {
    const el = book.current!;
    // Open on the page in the address, so a reload or a shared link lands where it left off.
    const start = ids.indexOf(location.hash.slice(1));
    if (start > 0) { go(start, false); }

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (turn.current.busy) return;
        const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
        if (i !== atRef.current) {
          atRef.current = i;
          setAt(i);
          history.replaceState(null, "", i === 0 ? location.pathname + location.search : `#${ids[i]}`);
        }
      });
    };
    const onResize = () => go(atRef.current, false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(atRef.current + 1);
      if (e.key === "ArrowLeft") go(atRef.current - 1);
    };

    // In book mode the pages do not scroll by hand. A short sideways swipe (about a
    // thumb's width) turns exactly one page, however long or fast the swipe is.
    let sx = 0, sy = 0, tracking = false;
    const SWIPE = 28;
    const onDown = (x: number, y: number) => { sx = x; sy = y; tracking = true; };
    const onUp = (x: number, y: number) => {
      if (!tracking) return;
      tracking = false;
      const dx = x - sx, dy = y - sy;
      if (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy) * 1.2) go(atRef.current + (dx < 0 ? 1 : -1));
    };
    const tStart = (e: TouchEvent) => { if (e.touches.length === 1) onDown(e.touches[0].clientX, e.touches[0].clientY); else tracking = false; };
    const tEnd = (e: TouchEvent) => { const c = e.changedTouches[0]; if (c) onUp(c.clientX, c.clientY); };
    const tCancel = () => { tracking = false; };
    const mDown = (e: MouseEvent) => onDown(e.clientX, e.clientY);
    const mUp = (e: MouseEvent) => onUp(e.clientX, e.clientY);
    // A trackpad swipe sends a burst of wheel events: take the first as one turn, then wait for it to go quiet.
    let wheelQuiet = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < 12 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
      const now = performance.now();
      if (now > wheelQuiet) go(atRef.current + (e.deltaX > 0 ? 1 : -1));
      wheelQuiet = now + 260;
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKey);
    if (turning) {
      el.classList.add("turns");
      el.addEventListener("touchstart", tStart, { passive: true });
      el.addEventListener("touchend", tEnd, { passive: true });
      el.addEventListener("touchcancel", tCancel, { passive: true });
      el.addEventListener("mousedown", mDown);
      window.addEventListener("mouseup", mUp);
      el.addEventListener("wheel", onWheel, { passive: true });
    }
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("touchstart", tStart);
      el.removeEventListener("touchend", tEnd);
      el.removeEventListener("touchcancel", tCancel);
      el.removeEventListener("mousedown", mDown);
      window.removeEventListener("mouseup", mUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [go, turning]);

  return (
    <>
      <main id="book" ref={book}>
        <section ref={cover} className={`page cover${at === 0 ? " active" : ""}`} id="cover">
          <div className="leaf">
          <div className="scroll">
            <div className="inner">
              <p className="for">A little book for</p>
              <h1>Angie</h1>
              <p className="sub">{COVER.lead}<span>{COVER.line}</span></p>
              <nav className="index" aria-label="All 26 letters">
                {PAGES.map((p, i) => (
                  <a
                    key={p.l}
                    href={`#letter-${p.l.toLowerCase()}`}
                    aria-label={`${p.l} is for ${p.word}`}
                    style={{ "--mark": `var(--${p.mark})`, "--i": i } as CSSProperties}
                    onClick={(e) => { e.preventDefault(); go(i + 1); }}
                  >
                    {p.l}
                  </a>
                ))}
              </nav>
              <p className="hint">Swipe, or pick a letter</p>
            </div>
          </div>
          </div>
        </section>
        {PAGES.map((p, i) => (
          <Page key={p.l} page={p} active={at === i + 1} near={Math.abs(at - (i + 1)) <= 1} />
        ))}
      </main>

      <nav className="bar" aria-label="Pages">
        <button className="step" type="button" aria-label="Previous page" disabled={at === 0} onClick={() => go(at - 1)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M7 1L3 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button id="where" type="button" aria-label="Back to the alphabet" onClick={() => go(0)}>
          {at === 0 ? "A to Z" : `${PAGES[at - 1].l} · ${at} / ${PAGES.length}`}
        </button>
        <button className="step" type="button" aria-label="Next page" disabled={at === last} onClick={() => go(at + 1)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </nav>
    </>
  );
}
