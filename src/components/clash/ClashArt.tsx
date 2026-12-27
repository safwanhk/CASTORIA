import "./clash.css";

const INK = "#1b1a2b";
const PUFFS = [
  [160, 74, 38], [112, 88, 35], [210, 88, 35], [74, 120, 34], [246, 120, 34],
  [108, 154, 35], [160, 164, 36], [212, 154, 35],
];
const BOLT = "196,84 230,36 238,50 264,22 268,34 306,2 286,60 274,54 266,86 252,78 236,112";
const SHINE = "214,76 234,50 242,62 266,36 270,46 292,20 276,50 266,44 252,68 244,60 230,84";
const STAR = "0,-10 3,-3.4 10,-3 4.6,1.6 6.4,9 0,4.8 -6.4,9 -4.6,1.6 -10,-3 -3,-3.4";
/** V, S and !, drawn as fat rounded strokes */
const LETTERS = "M100 98 L117 146 L137 92 M190 98 C178 86 156 90 157 105 C158 120 188 113 189 130 C190 147 164 150 153 139 M217 88 L213 126 M211 146 L211 147";

/** Jagged ink line between the two corners. Slides along with --cut. */
export function ClashBolt() {
  return (
    <svg className="clash-bolt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <polygon
        fill={INK}
        points="54,0 59,0 55.2,19 57.4,18 51,50 48.5,80 46,100 41,100 44.8,81 42.6,82 49,50 51.5,20"
      />
    </svg>
  );
}

/** The comic "VS!" cloud with lightning in every corner. */
export function ClashBadge() {
  return (
    <svg className="clash-badge" viewBox="0 -4 320 248" aria-hidden>
      {["", "translate(320 0) scale(-1 1)", "translate(0 240) scale(1 -1)", "translate(320 240) scale(-1 -1)"].map((t) => (
        <g key={t} transform={t}>
          <polygon points={BOLT} fill="#f07c00" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
          <polygon points={SHINE} fill="#ffb01f" />
        </g>
      ))}
      <path
        d="M150 40 L146 4 M170 200 L176 236 M40 100 L6 88 M280 142 L314 154"
        stroke={INK}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g fill={INK}>
        {PUFFS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 7} />)}
      </g>
      <g fill="#fff">
        {PUFFS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
        <ellipse cx="160" cy="120" rx="100" ry="50" />
      </g>
      {[[160, 58], [160, 184], [62, 122], [258, 122]].map(([x, y]) => (
        <polygon
          key={`${x}-${y}`}
          points={STAR}
          transform={`translate(${x} ${y})`}
          fill="#ff9c1a"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" transform="rotate(-5 160 120)">
        <path d={LETTERS} stroke="rgba(27,26,43,0.25)" strokeWidth="27" transform="translate(5 9)" />
        <path d={LETTERS} stroke={INK} strokeWidth="27" />
        <path d={LETTERS} stroke="#ff9410" strokeWidth="15" />
      </g>
    </svg>
  );
}
