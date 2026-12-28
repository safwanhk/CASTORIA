import type { ReactNode } from "react";

/**
 * Flat drawings behind each floor, right-heavy so the headline has room.
 * Whatever moves is a layer of its own: the browser slides a finished picture
 * instead of redrawing the scene on every frame.
 */
export function FloorScene({ level }: { level: number }) {
  const Drawing = [Cafe, Gym, Villa, Sky][level];
  return (
    <div className="floor__scene" aria-hidden>
      <Drawing />
    </div>
  );
}

function Layer({ move, children }: { move?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 800 640"
      preserveAspectRatio="xMaxYMax slice"
      className={move ? `floor__${move}` : undefined}
    >
      {children}
    </svg>
  );
}

function Cloud({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={fill}
      d="M30 80a30 30 0 0 1 4-60 46 46 0 0 1 84-8 36 36 0 0 1 58 14 28 28 0 0 1 6 54z"
    />
  );
}

const STARS = [[735, 80, 1.3], [760, 330, 0.9], [440, 50, 0.8], [470, 250, 0.6]];

function Sky() {
  return (
    <>
      <Layer>
        <circle cx="590" cy="300" r="270" fill="#4b3ce4" />
        <circle cx="590" cy="300" r="205" fill="#6456f5" />
        <circle cx="590" cy="300" r="136" fill="#ffe9b8" />
      </Layer>
      <Layer move="twinkle">
        {STARS.map(([x, y, s]) => (
          <path
            key={x}
            fill="#fff"
            transform={`translate(${x} ${y}) scale(${s})`}
            d="M0-13C1-3 3-1 13 0 3 1 1 3 0 13-1 3-3 1-13 0-3-1-1-3 0-13z"
          />
        ))}
      </Layer>
      <Layer move="drift">
        <Cloud x={290} y={390} s={1.1} fill="#a79dff" />
        <Cloud x={680} y={200} s={0.9} fill="#a79dff" />
      </Layer>
      <Layer move="drift-back">
        <Cloud x={610} y={400} s={1.5} fill="#cfc8ff" />
        <Cloud x={380} y={450} s={1.2} fill="#cfc8ff" />
      </Layer>
      <Layer>
        <path
          fill="#f3f0ff"
          d="M-20 660v-56a60 60 0 0 1 96-30 84 84 0 0 1 146-18 74 74 0 0 1 112 10 92 92 0 0 1 158-14 80 80 0 0 1 124 8 86 86 0 0 1 134 14 60 60 0 0 1 80 40v46z"
        />
      </Layer>
    </>
  );
}

const arch = (r: number) => `M${610 - r} 660V330a${r} ${r} 0 0 1 ${2 * r} 0V660z`;

function Villa() {
  return (
    <>
      <Layer move="arch">
        <path fill="#9a2ad4" d={arch(290)} />
        <path fill="#b235d2" d={arch(232)} />
        <path fill="#d046bb" d={arch(174)} />
        <path fill="#ff9d7a" d={arch(118)} />
      </Layer>
      <Layer move="sun">
        <circle cx="610" cy="330" r="76" fill="#fff0c2" />
      </Layer>
      <Layer>
        <path fill="#5c1290" d="M-20 556h840v110H-20z" />
        <ellipse cx="590" cy="600" rx="230" ry="26" fill="#7a22b4" />
      </Layer>
    </>
  );
}

function Gym() {
  return (
    <>
      <Layer move="beam">
        <path fill="#d9362f" d="M360-500h90l180 1100H190z" />
      </Layer>
      <Layer move="beam-back">
        <path fill="#ea5640" d="M660-500h90l90 1100H440z" />
      </Layer>
      <Layer>
        <path fill="#7d1220" d="M-20 540h840v120H-20z" />
        <path fill="#fff1e6" d="M-20 548h840v-14H-20z" />
        <g fill="none" strokeWidth="11" strokeLinecap="round">
          <path stroke="#fff" d="M420 320Q610 342 820 316" />
          <path stroke="#ffd34d" d="M420 386Q610 406 820 382" />
          <path stroke="#fff" d="M420 452Q610 470 820 448" />
        </g>
        <path fill="#2b0a1c" d="M400 290h28v256h-28z" />
        <path fill="#ffd34d" d="M394 306h40v28h-40zM394 372h40v28h-40zM394 438h40v28h-40z" />
      </Layer>
    </>
  );
}

// x, top of the body, its height, up or down
const CANDLES = [
  [292, 440, 110, 0], [358, 380, 120, 1], [424, 330, 110, 0], [490, 250, 170, 1],
  [556, 210, 150, 0], [622, 170, 190, 1], [688, 200, 110, 0], [754, 90, 210, 1],
];

function Candles({ odd }: { odd: 0 | 1 }) {
  return CANDLES.filter((_, i) => i % 2 === odd).map(([x, y, h, up]) => (
    <g key={x}>
      <path
        stroke={up ? "#0b7f57" : "#c5352b"}
        strokeWidth="5"
        strokeLinecap="round"
        d={`M${x} ${y - 34}v${h + 68}`}
      />
      <rect x={x - 21} y={y} width="42" height={h} rx="7" fill={up ? "#12a873" : "#ec5143"} />
    </g>
  ));
}

function Cafe() {
  return (
    <>
      <Layer>
        <circle cx="610" cy="330" r="280" fill="#ffc46b" />
      </Layer>
      <Layer move="candles">
        <Candles odd={0} />
      </Layer>
      <Layer move="candles-back">
        <Candles odd={1} />
      </Layer>
      <Layer>
        <path fill="#6b2c10" d="M-20 560h840v100H-20z" />
        <path fill="#8d3f18" d="M-20 548h840v22H-20z" />
      </Layer>
    </>
  );
}
