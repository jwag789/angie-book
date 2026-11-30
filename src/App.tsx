import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PAGES } from "./content";
import { Page } from "./components/Page";
import { Draft, calm } from "./components/bits";

const ids = ["cover", ...PAGES.map((p) => `letter-${p.l.toLowerCase()}`)];

export default function App() {
  const book = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const atRef = useRef(0);
  const last = ids.length - 1;

  const go = useCallback((i: number, smooth = true) => {
    const el = book.current;
    if (!el) return;
    i = Math.max(0, Math.min(last, i));
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !calm() ? "smooth" : "auto" });
  }, [last]);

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
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey);
    };
  }, [go]);

  return (
    <>
      <main id="book" ref={book}>
        <section className={`page cover${at === 0 ? " active" : ""}`} id="cover">
          <div className="scroll">
            <div className="inner">
              <p className="for">A little book for</p>
              <h1>Angie</h1>
              <p className="sub">A to Z, from Justin</p>
              <div className="rule" />
              <nav className="index" aria-label="All 26 letters">
                {PAGES.map((p, i) => (
                  <a
                    key={p.l}
                    href={`#letter-${p.l.toLowerCase()}`}
                    aria-label={`${p.l} is for ${p.word}`}
                    style={{ "--mark": `var(--${p.mark})` } as CSSProperties}
                    onClick={(e) => { e.preventDefault(); go(i + 1); }}
                  >
                    {p.l}
                  </a>
                ))}
              </nav>
              <p className="hint">Swipe, tap Next, or pick a letter.</p>
              <Draft>dashed boxes like this one and the "maybe" tags are only for you. They come out before Angie sees it.</Draft>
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
