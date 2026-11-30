/**
 * K: the Kingdom skyline builds itself on the horizon, then a heart rises
 * behind the towers like the sun and stays there, beating slowly.
 * The motion is all CSS, keyed off the page's "active" class.
 */
export function KingdomHeart() {
  // Heart, drawn around 0,0 and about 2 wide.
  const heart = "M0,-0.36 C-0.26,-0.78 -1,-0.62 -1,-0.04 C-1,0.42 -0.46,0.76 0,1.06 C0.46,0.76 1,0.42 1,-0.04 C1,-0.62 0.26,-0.78 0,-0.36 Z";
  return (
    <svg className="kscene" viewBox="0 0 800 760" role="img" aria-label="The Kingdom Web Builders skyline with a heart rising behind it">
      <defs>
        <radialGradient id="k-heart" cx="36%" cy="26%" r="85%">
          <stop offset="0" stopColor="#f0718a" />
          <stop offset="0.45" stopColor="#c8243f" />
          <stop offset="1" stopColor="#8f1229" />
        </radialGradient>
        <radialGradient id="k-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#e8566f" stopOpacity=".5" />
          <stop offset="0.6" stopColor="#e8566f" stopOpacity=".14" />
          <stop offset="1" stopColor="#e8566f" stopOpacity="0" />
        </radialGradient>
        {/* Everything above the logo's curved horizon. The heart never shows below it. */}
        <clipPath id="k-sky"><path d="M0,0 H800 V758 Q400,672 0,758 Z" /></clipPath>
      </defs>
      <g clipPath="url(#k-sky)">
        <g className="k-rise">
          <circle className="k-glow" cx="400" cy="370" r="400" fill="url(#k-glow)" />
          <g className="k-beat">
            <path d={heart} transform="translate(400 385) scale(262)" fill="url(#k-heart)" />
            <path d="M-0.72,-0.2 C-0.7,-0.44 -0.52,-0.56 -0.36,-0.56" transform="translate(400 385) scale(262)" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth=".035" strokeLinecap="round" />
          </g>
        </g>
      </g>
      <g className="k-city">
        <image href="media/kingdom-mark.png" x="0" y="327" width="800" height="433" />
      </g>
    </svg>
  );
}
