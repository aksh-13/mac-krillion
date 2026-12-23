"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dive, reducedMotion } from "@/lib/motion";
import { MAX_DEPTH, ZONES } from "@/lib/zones";
import { Particles, burst } from "./Particles";
import { Squirrel } from "./Squirrel";

/** Pixels of scenery per metre. The whole world is one tall drawing that slides behind the diver. */
const PX = 0.6;
const at = (m: number) => m * PX;

const BOOKS = ["#fdbf57", "#c9553b", "#3f7f86", "#e9dcc3", "#a3155a", "#5b8a5a"];
/** Fixed pseudo-random so server and browser draw the same shelves. */
const rand = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;

const Shelf = ({ x, y, seed }: { x: number; y: number; seed: number }) => {
  let left = x + 8;
  return (
    <g>
      <rect x={x} y={y} width="300" height="150" fill="#2b0615" />
      {Array.from({ length: 34 }, (_, i) => {
        const row = i < 17 ? 0 : 1;
        if (i === 17) left = x + 8;
        const r = rand(seed * 50 + i);
        const w = 10 + r * 9;
        const h = 40 + rand(seed * 90 + i) * 20;
        const bx = left;
        left += w + 1.5;
        if (r < 0.1 || bx + w > x + 292) return null;
        return <rect key={i} x={bx.toFixed(1)} y={(y + 70 + row * 74 - h).toFixed(1)} width={w.toFixed(1)} height={h.toFixed(1)} fill={BOOKS[Math.floor(r * 60) % BOOKS.length]} />;
      })}
      <path d={`M${x} ${y + 72}h300M${x} ${y + 147}h300`} stroke="#8a5a34" strokeWidth="6" />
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

const Soil = () => (
  <svg className="art" viewBox="0 0 1400 600" style={{ top: 0, height: at(1000) }}>
    <path d="M0 0h1400v34q-60 22-120 4t-140 6-130 0-140 4-150-6-120 6-140-4-130 4-150-6-180 6z" fill="#5f8a49" />
    <g fill="none" stroke="#2f1814" strokeWidth="7" strokeLinecap="round">
      <path d="M70 34c4 60-20 90-8 150M70 60c30 40 34 60 62 74M1010 34c-6 70 24 80 14 160M1010 80c-30 20-40 50-70 58M1340 34c-10 60-40 70-38 130" />
    </g>
    <g fill="#6b443a">
      <ellipse cx="260" cy="190" rx="54" ry="26" /><ellipse cx="1150" cy="300" rx="70" ry="30" /><ellipse cx="420" cy="420" rx="40" ry="20" /><ellipse cx="930" cy="470" rx="58" ry="24" /><ellipse cx="120" cy="500" rx="66" ry="28" />
    </g>
    <g transform="translate(330 300) rotate(-14)"><rect width="104" height="66" rx="7" fill="#e9e4dc" /><path d="M0 7q0-7 7-7h90q7 0 7 7v12H0z" fill="#7a003c" /><rect x="10" y="28" width="24" height="29" fill="#a9b4b8" /><path d="M44 34h48M44 46h34" stroke="#8d8374" strokeWidth="5" /></g>
    <g transform="translate(1000 380) rotate(10)" fill="none" stroke="#d9cbb0" strokeWidth="7"><path d="M0 0q34-44 70 0t-14 40-30-14 14-22" strokeLinecap="round" /></g>
    <g transform="translate(1090 160) rotate(18)"><path d="M0 0h44l-6 66H6z" fill="#c8443a" /><path d="M-4-8h52v10H-4z" fill="#f2ebe0" /></g>
  </svg>
);

const Library = () => (
  <svg className="art" viewBox="0 0 1400 900" style={{ top: at(1000), height: at(1500) }}>
    <rect width="1400" height="26" fill="#23090f" />
    {[0, 1, 2, 3].flatMap((r) => [40, 360, 760, 1080].map((x, c) => <Shelf key={`${r}${c}`} x={x} y={120 + r * 195} seed={r * 4 + c + 1} />))}
    <g fill="#fbe3a4">{[190, 510, 910, 1230].map((x) => <path key={x} d={`M${x - 50} 26h100l40 60h-180z`} opacity=".45" />)}</g>
    <g transform="translate(610 44)"><rect width="180" height="50" rx="5" fill="#fdbf57" /><text x="90" y="35" textAnchor="middle" fontSize="28" fontWeight="800" fill="#2c0a19">SILENT FLOOR</text></g>
  </svg>
);

const Tunnels = () => (
  <svg className="art" viewBox="0 0 1400 1200" style={{ top: at(2500), height: at(2000) }}>
    <rect width="1400" height="30" fill="#1c2624" />
    <g stroke="#33413e" strokeWidth="3">{Array.from({ length: 23 }, (_, i) => <path key={i} d={`M0 ${80 + i * 50}h1400`} />)}</g>
    {[130, 480, 830].map((y, i) => (
      <g key={y} fill="none" strokeLinejoin="round">
        <path d={`M0 ${y}H${380 + i * 60}v120H1400`} stroke="#141c1b" strokeWidth="44" />
        <path d={`M0 ${y}H${380 + i * 60}v120H1400`} stroke={["#fdbf57", "#8fa39d", "#c9553b"][i]} strokeWidth="32" />
        <path d={`M0 ${y - 8}H${384 + i * 60}v120H1400`} stroke="#fff" strokeWidth="4" opacity=".35" />
        <path d={`M150 ${y - 24}v48M1100 ${y + 96}v48M1260 ${y + 96}v48`} stroke="#141c1b" strokeWidth="14" />
      </g>
    ))}
    {[[260, 330], [1010, 390], [220, 700], [1120, 740], [900, 1080]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y})`} className={i % 2 ? "" : "flicker"}><circle r="90" fill="#fbe3a4" opacity=".13" /><circle r="22" fill="#fdeebc" /><path d="M-24 0h48M0-24v48M-17-17l34 34M17-17l-34 34" stroke="#141c1b" strokeWidth="4" /></g>
    ))}
    <g transform="translate(180 1010)"><rect width="250" height="64" rx="6" fill="#7a003c" /><text x="24" y="44" fontSize="36" fontWeight="800" fill="#fff">REACTOR</text><path d="M176 32h46m-18-16 18 16-18 16" fill="none" stroke="#fdbf57" strokeWidth="8" /></g>
    <text x="560" y="470" fontSize="40" fontWeight="800" fill="#6f8680" transform="rotate(-5 560 470)">class of &apos;74 was here</text>
  </svg>
);

const Pool = () => (
  <svg className="art" viewBox="0 0 1400 1900" style={{ top: at(4500), height: 1900 }}>
    <path d="M0 0h1400v24H0z" fill="#8fa39d" />
    <g stroke="#fdbf57" strokeWidth="8"><path d="M0-60h540M860-60h540" />{[40, 200, 360, 520, 880, 1040, 1200, 1360].map((x) => <path key={x} d={`M${x}-60V0`} />)}</g>
    <g fill="#7fd6ff" opacity=".07"><path d="M560 24h80L400 1300H120zM700 24h90l90 1300H620zM850 24h60l420 1300h-240z" /></g>
    <g fill="none" stroke="#9be8ff" strokeWidth="3" opacity=".4">{[[240, 300, 12], [270, 340, 7], [1130, 520, 14], [1170, 470, 8], [330, 820, 10], [1050, 960, 9], [1080, 1010, 15]].map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} />)}</g>
    <g transform="translate(700 1640)">
      <ellipse className="glow" rx="640" ry="430" fill="url(#core)" />
      <rect x="-290" y="-20" width="580" height="34" fill="#495965" />
      {Array.from({ length: 13 }, (_, i) => <g key={i}><rect x={-268 + i * 42} y="10" width="30" height="230" fill="#0d4f86" /><rect x={-260 + i * 42} y="10" width="14" height="230" fill="#c8f5ff" /></g>)}
      <rect x="-310" y="236" width="620" height="40" fill="#495965" />
    </g>
    <defs><radialGradient id="core"><stop offset="0" stopColor="#c8f5ff" /><stop offset=".25" stopColor="#37b4ff" stopOpacity=".85" /><stop offset="1" stopColor="#0a4a9a" stopOpacity="0" /></radialGradient></defs>
  </svg>
);

const Scenery = memo(function Scenery() {
  return (
    <>
      <Cloud y={430} s={1.1} className="c1" /><Cloud y={330} s={0.7} className="c2" /><Cloud y={520} s={0.85} className="c3" />
      <Campus />
      <Bus />
      <div className="layer soil" style={{ top: 0, height: at(1000) }} />
      <div className="layer library" style={{ top: at(1000), height: at(1500) }} />
      <div className="layer tunnels" style={{ top: at(2500), height: at(2000) }} />
      <div className="layer pool" style={{ top: at(4500), height: 2600 }} />
      <Soil /><Library /><Tunnels /><Pool />
      {Array.from({ length: MAX_DEPTH / 500 }, (_, i) => (i + 1) * 500).map((m) => (
        <span key={m} className="mark" style={{ top: at(m) }}>{m.toLocaleString("en-CA")} m</span>
      ))}
      {ZONES.slice(1).map((z) => <span key={z.name} className="zone-mark" style={{ top: at(z.from) }}>{z.name}</span>)}
    </>
  );
});

/** What the diver just earned, floated up beside the squirrel. `id` changes with every answer. */
export type Gain = { id: string; text: string };

export function World({ diving, gain }: { diving: boolean; gain: Gain | null }) {
  const world = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [banner, setBanner] = useState<{ key: number; name: string } | null>(null);
  const standing = useSyncExternalStore(dive.watch, () => dive.shown() === 0, () => true);

  useEffect(() => {
    const paint = () => {
      ground.current!.style.transform = `translate3d(0, ${-at(dive.depth())}px, 0)`;
      world.current!.style.setProperty("--v", dive.speed().toFixed(3));
      world.current!.style.setProperty("--deep", (Math.max(0, dive.depth()) / MAX_DEPTH).toFixed(3));
    };
    paint();
    const stopWatching = dive.watch(paint);
    let key = 0;
    const stopListening = dive.on((e) => {
      if (e.type === "zone") {
        setBanner({ key: ++key, name: e.name });
        burst(e.index >= 3 ? ["#c8f5ff", "#7fd6ff", "#fff"] : ["#fdbf57", "#fff"], 26, 1.2);
      }
      if (e.type === "land" && !reducedMotion())
        body.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.16, .8)", offset: 0.25 }, { transform: "scale(.93, 1.09)", offset: 0.55 }, { transform: "scale(1.03, .98)", offset: 0.8 }, { transform: "scale(1)" }], { duration: 620, easing: "ease-out" });
    });
    return () => {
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
        <div className="lean"><div ref={body}><Squirrel className="squirrel" /></div></div>
        {gain && <span key={gain.id} className="gain">{gain.text}</span>}
      </div>
      {banner && <p key={banner.key} className="banner">{banner.name}</p>}
    </div>
  );
}
