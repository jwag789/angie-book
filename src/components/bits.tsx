import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { DRAFT } from "../content";

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A dashed note only Justin sees while DRAFT is on. */
export function Draft({ children }: { children: ReactNode }) {
  return DRAFT ? <p className="draft">Draft only: {children}</p> : null;
}

/** A muted loop that plays only while its page is on screen. */
export function Loop({ src, poster, active, style }: { src: string; poster?: string; active: boolean; style?: React.CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active && !calm()) v.play().catch(() => {});
    else v.pause();
  }, [active]);
  return <video ref={ref} src={src} poster={poster} style={style} muted loop playsInline preload={active ? "auto" : "none"} />;
}

// The one big thing on a page (its picture, phone, globe...) that may give up height on a short screen.
const MEDIA = ".art.whole img,.art:not(.whole),.phone,.globe-box,.oblea-stage,.kscene,.pl-cover,.deck,.tv-screen";
const LEAST = 0.55; // it never gets smaller than this share of its usual height

/**
 * Pages never scroll, so everything on a page has to fit above the Back / Next
 * buttons on any phone. When it does not, the page's picture gives up height
 * first; if that is still not enough, the whole page is scaled down a touch.
 */
export function useFit(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = ref.current;
    const scroll = page?.querySelector<HTMLElement>(".scroll");
    const inner = page?.querySelector<HTMLElement>(".inner");
    if (!page || !scroll || !inner) return;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const media = inner.querySelector<HTMLElement | SVGElement>(MEDIA);
      if (media) media.style.maxHeight = "";
      inner.style.transform = "";
      const room = scroll.clientHeight;
      if (!room) return;
      let over = inner.offsetHeight - room;
      if (over > 0.5 && media) {
        const h = media.getBoundingClientRect().height;
        media.style.maxHeight = `${Math.max(h * LEAST, h - over)}px`;
        over = inner.offsetHeight - room;
      }
      if (over > 0.5) {
        // Scale the words, not the gap kept clear above the buttons.
        const foot = parseFloat(getComputedStyle(inner).paddingBottom) || 0;
        inner.style.transform = `scale(${(room - foot) / (inner.offsetHeight - foot)})`;
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(fit); };
    const ro = new ResizeObserver(ask);
    ro.observe(scroll); ro.observe(inner);
    // Words or pictures arriving later (a quiz answer, a loaded photo) change what has to fit.
    const mo = new MutationObserver(ask);
    mo.observe(inner, { childList: true, subtree: true, characterData: true });
    inner.addEventListener("load", ask, true);
    document.fonts?.ready.then(ask);
    fit();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); inner.removeEventListener("load", ask, true); };
  }, [ref]);
}
