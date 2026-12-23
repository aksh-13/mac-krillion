"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dive, reducedMotion } from "@/lib/motion";
import { MAX_DEPTH, ZONES } from "@/lib/zones";
import { Particles, burst } from "./Particles";
import { Mascot } from "./Mascot";

/** Pixels of scenery per metre. A 100 m answer falls about half a screen, a 1,000 m one about six. */
const PX = 5;
const at = (m: number) => m * PX;

const BOOKS = ["#fdbf57", "#c9553b", "#3f7f86", "#e9dcc3", "#a3155a", "#5b8a5a"];
/** Fixed pseudo-random so server and browser draw the same shelves. */
const rand = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;

const SHELVES = 5;
const Shelf = ({ seed }: { seed: number }) => {
  let left = 8;
  return (
    <g id={`shelf${seed}`}>
      <rect width="300" height="150" fill="#2b0615" />
      {Array.from({ length: 34 }, (_, i) => {
        const row = i < 17 ? 0 : 1;
        if (i === 17) left = 8;
        const r = rand(seed * 50 + i);
        const w = 10 + r * 9;
        const h = 40 + rand(seed * 90 + i) * 20;
        const x = left;
        left += w + 1.5;
        if (r < 0.1 || x + w > 292) return null;
        return <rect key={i} x={x.toFixed(1)} y={(70 + row * 74 - h).toFixed(1)} width={w.toFixed(1)} height={h.toFixed(1)} fill={BOOKS[Math.floor(r * 60) % BOOKS.length]} />;
      })}
      <path d="M0 72h300M0 147h300" stroke="#8a5a34" strokeWidth="6" />
    </g>
  );
};

const Tree = ({ x, s = 1 }: { x: number; s?: number }) => (
  <g transform={`translate(${x} 0) scale(${s})`}>
    <path d="M-6 0V-60H6V0z" fill="#4a2a22" />
    <path d="M0-210-52-110h22l-36 62H66L30-110h22z" fill="#2f5d4a" />
  </g>
);

const Campus = () => (
  <svg className="art" viewBox="0 -420 1400 420" style={{ bottom: "100%", height: 420 }}>
    <path d="M0-60C200-130 380-80 560-100s420-70 840-10V0H0z" fill="#9fc0b2" />
    <g fill="#8d8374">
      <path d="M150 0v-170h150v-90h26v-22h16v22h42v-22h16v22h26v90h150V0z" />
    </g>
    <path d="M140-170h170v-12H140zM416-170h170v-12H416z" fill="#6d6458" />
    <g fill="#f6d98b">
      {[176, 216, 256, 450, 490, 530].map((x) => <path key={x} d={`M${x}-40v-70q11-18 22 0v70z`} />)}
      <path d="M344-150v-62q19-26 38 0v62z" />
    </g>
    <path d="M336 0v-70q27-40 54 0V0z" fill="#3b2a26" />
    <Tree x={70} /><Tree x={1010} s={1.1} /><Tree x={1240} s={0.85} /><Tree x={1340} s={1.2} />
    <g transform="translate(860 0)">
      <path d="M0 0v-150h8V0z" fill="#495965" />
      <path d="M-62-154h132v40H-62z" fill="#7a003c" />
      <text x="4" y="-126" textAnchor="middle" fill="#fff" fontSize="21" fontWeight="800">MAIN CAMPUS</text>
    </g>
  </svg>
);

const Cloud = ({ y, s, className }: { y: number; s: number; className: string }) => (
  <svg className={`cloud ${className}`} viewBox="0 0 200 70" style={{ bottom: y, width: 200 * s }}><path d="M30 66a26 26 0 0 1 6-51 40 40 0 0 1 74-4 30 30 0 0 1 50 16 20 20 0 0 1 8 39z" fill="#fff" opacity=".8" /></svg>
);

/** The 51, running about as often as it feels like. */
const Bus = () => (
  <svg className="bus" viewBox="0 0 270 104">
    <rect x="2" y="4" width="262" height="82" rx="10" fill="#fdbf57" />
    <path d="M2 58h262v18a10 10 0 0 1-10 10H12A10 10 0 0 1 2 76z" fill="#495965" />
    <g fill="#cfe9f3"><rect x="14" y="26" width="40" height="28" rx="3" /><rect x="60" y="26" width="40" height="28" rx="3" /><rect x="142" y="26" width="40" height="28" rx="3" /><rect x="226" y="22" width="34" height="38" rx="3" /></g>
    <rect x="106" y="24" width="30" height="58" rx="2" fill="#9db8c2" /><rect x="188" y="24" width="32" height="58" rx="2" fill="#9db8c2" />
    <rect x="96" y="7" width="124" height="14" rx="2" fill="#120d0f" /><text x="158" y="18" textAnchor="middle" fontSize="12" fontWeight="800" fill="#ffb066">51 UNIVERSITY</text>
    {[54, 212].map((x) => <g key={x}><circle cx={x} cy="87" r="16" fill="#120d0f" /><circle cx={x} cy="87" r="7" fill="#a9b4b8" /></g>)}
  </svg>
);

const Art = ({ h, children }: { h: number; children: React.ReactNode }) => <svg className="art" viewBox={`0 0 1400 ${h}`} style={{ top: 0, height: h }}>{children}</svg>;
/** Numbers scattered over a tile, the same on server and browser. */
const scatter = (tile: number, count: number, h: number) => Array.from({ length: count }, (_, i) => { const k = tile * 31 + i * 7 + 1; return { k, x: Math.round(rand(k) * 1360 + 20), y: Math.round(((i + rand(k + 3)) / count) * h), r: rand(k + 5) }; });

const Card = () => <><rect width="104" height="66" rx="7" fill="#e9e4dc" /><path d="M0 7q0-7 7-7h90q7 0 7 7v12H0z" fill="#7a003c" /><rect x="10" y="28" width="24" height="29" fill="#a9b4b8" /><path d="M44 34h48M44 46h34" stroke="#8d8374" strokeWidth="5" /></>;
const Fossil = () => <path d="M0 0q34-44 70 0t-14 40-30-14 14-22" fill="none" stroke="#d9cbb0" strokeWidth="7" strokeLinecap="round" />;
const Cup = () => <><path d="M0 0h44l-6 66H6z" fill="#c8443a" /><path d="M-4-8h52v10H-4z" fill="#f2ebe0" /></>;
const Acorns = () => <>{[[0, 0], [44, 8], [22, -34], [84, 2], [64, -28]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><ellipse rx="17" ry="21" fill="#b9793f" /><path d="M-20-6q20-28 40 0z" fill="#6d4526" /></g>)}</>;
const Bone = () => <g fill="#e6dcc6"><rect x="10" y="-8" width="150" height="16" rx="8" />{[[10, -9], [10, 9], [160, -9], [160, 9]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="14" />)}</g>;
const Textbook = () => <><rect width="120" height="84" rx="5" fill="#3f7f86" /><path d="M6 84h114v10H10q-6-4-4-10z" fill="#f2ebe0" /><text x="60" y="38" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">CALCULUS</text><text x="60" y="62" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">NEVER OPENED</text></>;
const BURIED = [[Card, Cup], [Acorns, Fossil], [Textbook, Bone], [Fossil, Card], [Bone, Acorns]] as const;

const Soil = ({ i }: { i: number }) => {
  const [Left, Right] = BURIED[i % BURIED.length]!;
  return (
    <Art h={1000}>
      {i === 0 && <><path d="M0 0h1400v34q-60 22-120 4t-140 6-130 0-140 4-150-6-120 6-140-4-130 4-150-6-180 6z" fill="#5f8a49" /><path d="M70 34c4 60-20 90-8 150M70 60c30 40 34 60 62 74M1010 34c-6 70 24 80 14 160M1010 80c-30 20-40 50-70 58M1340 34c-10 60-40 70-38 130" fill="none" stroke="#2f1814" strokeWidth="7" strokeLinecap="round" /></>}
      <g fill="#6b443a">{scatter(i + 1, 9, 960).filter((s) => i > 0 || s.y > 150).map((s) => <ellipse key={s.k} cx={s.x} cy={s.y} rx={34 + s.r * 46} ry={16 + s.r * 18} />)}</g>
      <g transform={`translate(${330 + (i % 2) * 110} 330) rotate(-14)`}><Left /></g>
      <g transform={`translate(${960 - (i % 2) * 90} 720) rotate(16)`}><Right /></g>
    </Art>
  );
};

const SIGNS = ["SILENT FLOOR", "EVEN MORE SILENT", "NO HOT FOOD", "OVERDUE SINCE 1987", "LAST OPEN OUTLET", "STAFF AND SQUIRRELS"];
const Library = ({ i }: { i: number }) => (
  <Art h={1250}>
    <rect width="1400" height="26" fill="#23090f" />
    {[0, 1, 2, 3, 4].flatMap((r) => [40, 360, 760, 1080].map((x, c) => <use key={`${r}${c}`} href={`#shelf${(i * 3 + r * 4 + c * 2) % SHELVES}`} x={x} y={150 + r * 215} />))}
    <g fill="#fbe3a4">{[190, 510, 910, 1230].map((x) => <path key={x} d={`M${x - 50} 26h100l40 60h-180z`} opacity=".45" />)}</g>
    <g transform="translate(555 44)"><rect width="290" height="54" rx="5" fill="#fdbf57" /><text x="145" y="37" textAnchor="middle" fontSize="27" fontWeight="800" fill="#2c0a19">{SIGNS[i % SIGNS.length]}</text></g>
  </Art>
);

const GRAFFITI = ["class of '74 was here", "you are not supposed to be here", "is this the way to BSB?", "I came down for a shortcut", "still looking for parking", "turn back, midterm season", "it hums at night", "almost there"];
const PIPES = ["#fdbf57", "#8fa39d", "#c9553b"];
const Tunnels = ({ i, last }: { i: number; last: boolean }) => (
  <Art h={1250}>
    <rect width="1400" height="30" fill="#1c2624" />
    <g stroke="#33413e" strokeWidth="3">{Array.from({ length: 23 }, (_, k) => <path key={k} d={`M0 ${80 + k * 50}h1400`} />)}</g>
    {[130, 480, 830].map((y, k) => {
      const x = 380 + ((i + k) % 3) * 240;
      return (
        <g key={y} fill="none" strokeLinejoin="round">
          <path d={`M0 ${y}H${x}v120H1400`} stroke="#141c1b" strokeWidth="44" />
          <path d={`M0 ${y}H${x}v120H1400`} stroke={PIPES[(k + i) % 3]} strokeWidth="32" />
          <path d={`M0 ${y - 8}H${x + 4}v120H1400`} stroke="#fff" strokeWidth="4" opacity=".35" />
          <path d={`M150 ${y - 24}v48M1100 ${y + 96}v48M1260 ${y + 96}v48`} stroke="#141c1b" strokeWidth="14" />
        </g>
      );
    })}
    {[[260, 330], [1010, 390], [220, 700], [1120, 740], [900, 1080]].map(([x, y], k) => (
      <g key={k} transform={`translate(${x} ${y})`} className={(k + i) % 2 ? "" : "flicker"}><circle r="90" fill="#fbe3a4" opacity=".13" /><circle r="22" fill="#fdeebc" /><path d="M-24 0h48M0-24v48M-17-17l34 34M17-17l-34 34" stroke="#141c1b" strokeWidth="4" /></g>
    ))}
    {last && <g transform="translate(180 1010)"><rect width="250" height="64" rx="6" fill="#7a003c" /><text x="24" y="44" fontSize="36" fontWeight="800" fill="#fff">REACTOR</text><path d="M176 32h46m-18-16 18 16-18 16" fill="none" stroke="#fdbf57" strokeWidth="8" /></g>}
    <text x="440" y="1070" fontSize="40" fontWeight="800" fill="#6f8680" transform="rotate(-4 440 1070)">{GRAFFITI[i % GRAFFITI.length]}</text>
  </Art>
);

const Duck = () => <><path d="M-46 6q46 44 88 0l12-24-30 8q-34-8-70 16z" fill="#fdbf57" /><circle cx="-24" cy="-22" r="22" fill="#fdbf57" /><path d="M-46-24l-20 8 20 8z" fill="#e08a3c" /><circle cx="-30" cy="-27" r="4" fill="#120d0f" /></>;
const Goggles = () => <g fill="#7fd6ff" fillOpacity=".5" stroke="#c9553b" strokeWidth="8"><circle r="26" /><circle cx="66" r="26" /><path d="M26 0h14M-26 0h-34M92 0h34" /></g>;
const Wrench = () => <path d="M0 0l110 44m0 0l22-8m-22 8l6 24" stroke="#a9b4b8" strokeWidth="14" strokeLinecap="round" fill="none" />;
const SUNK = [Duck, Goggles, Wrench];
const Pool = ({ i }: { i: number }) => {
  const Thing = SUNK[i % SUNK.length]!;
  return (
    <Art h={1250}>
      {i === 0 && <><path d="M0 0h1400v24H0z" fill="#8fa39d" /><g fill="#7fd6ff" opacity=".07"><path d="M560 24h80L400 1250H120zM700 24h90l90 1226H620zM850 24h60l420 1226h-240z" /></g></>}
      <path d="M0 312h1400M0 937h1400" stroke="#9be8ff" strokeWidth="3" strokeDasharray="60 40" opacity=".14" />
      <g fill="none" stroke="#9be8ff" strokeWidth="3" opacity=".4">{scatter(i + 40, 12, 1250).map((s) => <circle key={s.k} cx={s.x} cy={s.y} r={6 + s.r * 12} />)}</g>
      <g transform={`translate(${i % 2 ? 1010 : 340} 640) rotate(${i % 2 ? 14 : -12})`}><Thing /></g>
    </Art>
  );
};

const Core = () => (
  <svg className="art" viewBox="0 0 1400 1300" style={{ top: 0, height: 1300 }}>
    <g transform="translate(700 190)">
      <ellipse className="glow" rx="640" ry="430" fill="url(#core)" />
      <rect x="-290" y="-20" width="580" height="34" fill="#495965" />
      {Array.from({ length: 13 }, (_, i) => <g key={i}><rect x={-268 + i * 42} y="10" width="30" height="230" fill="#0d4f86" /><rect x={-260 + i * 42} y="10" width="14" height="230" fill="#c8f5ff" /></g>)}
      <rect x="-310" y="236" width="620" height="40" fill="#495965" />
    </g>
    <defs><radialGradient id="core"><stop offset="0" stopColor="#c8f5ff" /><stop offset=".25" stopColor="#37b4ff" stopOpacity=".85" /><stop offset="1" stopColor="#0a4a9a" stopOpacity="0" /></radialGradient></defs>
  </svg>
);

/** The world is a stack of tiles. Only the ones near the diver are shown, so a phone never holds all 35,000 px. */
type Tile = { top: number; h: number; layer: string; art: React.ReactNode };
const stack = (from: number, to: number, h: number, layer: string, art: (i: number, last: boolean) => React.ReactNode): Tile[] => {
  const count = Math.round((at(to) - at(from)) / h);
  return Array.from({ length: count }, (_, i) => ({ top: at(from) + i * h, h, layer, art: art(i, i === count - 1) }));
};
const TILES: Tile[] = [
  ...stack(0, 1000, 1000, "soil", (i) => <Soil i={i} />),
  ...stack(1000, 2500, 1250, "library", (i) => <Library i={i} />),
  ...stack(2500, 4500, 1250, "tunnels", (i, last) => <Tunnels i={i} last={last} />),
  ...stack(4500, MAX_DEPTH, 1250, "pool", (i) => <Pool i={i} />),
  { top: at(MAX_DEPTH), h: 1300, layer: "pool", art: <Core /> },
];
const SKY = 800; // height of the campus above ground, clouds included
const MARKS = Array.from({ length: MAX_DEPTH / 100 }, (_, i) => (i + 1) * 100);

const Scenery = memo(function Scenery() {
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }}><defs>{Array.from({ length: SHELVES }, (_, i) => <Shelf key={i} seed={i} />)}</defs></svg>
      <div className="tile" data-top="0" data-from={-SKY} data-to="0">
        <Cloud y={430} s={1.1} className="c1" /><Cloud y={330} s={0.7} className="c2" /><Cloud y={520} s={0.85} className="c3" />
        <Campus />
        <Bus />
      </div>
      {TILES.map(({ top, h, layer, art }) => (
        <div key={top} className={`tile ${layer}`} data-top={top} data-from={top} data-to={top + h} style={{ height: h + 1, transform: `translate3d(0, ${top}px, 0)`, display: top > 1000 ? "none" : undefined, "--p": (top / at(MAX_DEPTH)).toFixed(3) } as React.CSSProperties}>
          {art}
          {MARKS.filter((m) => at(m) >= top && at(m) < top + h).map((m) => <span key={m} className={m % 500 ? "mark small" : "mark"} style={{ top: at(m) - top }}>{m.toLocaleString("en-CA")} m</span>)}
          {ZONES.slice(1).filter((z) => at(z.from) === top).map((z) => <span key={z.name} className="zone-mark" style={{ top: 0 }}>{z.name}</span>)}
        </div>
      ))}
    </>
  );
});

/** What the diver just earned, floated up beside the diver. `id` changes with every answer. */
export type Gain = { id: string; text: string; size: number; ms: number };

export function World({ diving, gain }: { diving: boolean; gain: Gain | null }) {
  const world = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [banner, setBanner] = useState<{ key: number; name: string } | null>(null);
  const standing = useSyncExternalStore(dive.watch, () => dive.shown() === 0, () => true);

  useEffect(() => {
    const tiles = [...ground.current!.querySelectorAll<HTMLElement>(".tile")].map((el) => ({ el, top: Number(el.dataset.top), from: Number(el.dataset.from), to: Number(el.dataset.to) }));
    const paint = () => {
      const y = at(dive.depth());
      const near = innerHeight * 1.4; // a tile appears this far off screen, so it's drawn before it's seen
      for (const { el, top, from, to } of tiles) {
        const show = from - y < near && to - y > -near;
        el.style.display = show ? "block" : "none";
        if (show) el.style.transform = `translate3d(0, ${(top - y).toFixed(1)}px, 0)`;
      }
      world.current!.style.setProperty("--v", dive.speed().toFixed(3));
      world.current!.style.setProperty("--deep", (Math.max(0, dive.depth()) / MAX_DEPTH).toFixed(3));
    };
    paint();
    addEventListener("resize", paint);
    const stopWatching = dive.watch(paint);
    let key = 0;
    const stopListening = dive.on((e) => {
      if (e.type === "zone") {
        setBanner({ key: ++key, name: e.name });
        burst(e.index >= 3 ? ["#c8f5ff", "#7fd6ff", "#fff"] : ["#fdbf57", "#fff"], 26, 1.2);
      }
      if (e.type === "land" && !reducedMotion() && e.force > 0) {
        const kick = 5 + e.force * 26;
        ground.current?.animate([0, -1, 0.7, -0.45, 0.25, 0].map((k) => ({ transform: `translateY(${k * kick}px)` })), { duration: 260 + e.force * 420, easing: "ease-out" });
        burst(["#fff", "#fdbf57"], Math.round(8 + e.force * 40), 0.8 + e.force * 0.8);
        body.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.16, .8)", offset: 0.25 }, { transform: "scale(.93, 1.09)", offset: 0.55 }, { transform: "scale(1.03, .98)", offset: 0.8 }, { transform: "scale(1)" }], { duration: 620, easing: "ease-out" });
      }
    });
    return () => {
      removeEventListener("resize", paint);
      stopWatching();
      stopListening();
    };
  }, []);

  return (
    <div className="world" aria-hidden="true" ref={world}>
      <div className="ground" ref={ground}><Scenery /></div>
      <div className="lamp" />
      <Particles px={PX} />
      <div className={`diver ${diving ? "diving" : ""} ${standing ? "standing" : ""}`}>
        <div className="lean"><div ref={body}><Mascot className="mascot" /></div></div>
        {gain && <span key={gain.id} className="gain" style={{ fontSize: `${1.7 + gain.size * 2.3}rem`, animationDuration: `${gain.ms}ms` }}>{gain.text}</span>}
      </div>
      {banner && <p key={banner.key} className="banner">{banner.name}</p>}
    </div>
  );
}
