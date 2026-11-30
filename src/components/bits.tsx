import { useEffect, useRef, type ReactNode } from "react";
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
