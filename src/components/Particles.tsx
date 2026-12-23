"use client";

import { useEffect, useRef } from "react";
import { dive, reducedMotion } from "@/lib/motion";
import { zoneAt } from "@/lib/zones";

/** Leaves, crumbs, pages, steam and bubbles: whatever floats where the diver is. */
type Mote = { x: number; y: number; z: number; r: number; a: number; spin: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; r: number; color: string };

let sparks: Spark[] = [];
/** Throws sparks out from the diver. */
export function burst(colors: string[], count: number, power = 1) {
  if (reducedMotion() || document.hidden) return;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = (90 + Math.random() * 300) * power;
    sparks.push({ x: 0, y: 0, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 120, life: 0.7 + Math.random() * 0.7, r: 2 + Math.random() * 4, color: colors[i % colors.length]! });
  }
}

const LEAF = ["#c9553b", "#e08a3c", "#fdbf57", "#7a003c"];

export function Particles({ px }: { px: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d");
    if (!g || reducedMotion()) return;
    let w = 0, h = 0, diverY = 0, motes: Mote[] = [], frame = 0;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      diverY = h * (h <= 560 ? 0.9 : 0.66);
      motes = Array.from({ length: w < 640 ? 34 : 64 }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.35 + Math.random() * 1.1, r: Math.random(), a: Math.random() * 6.3, spin: Math.random() - 0.5 }));
    };
    size();
    let then = performance.now(), depth = dive.depth();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      const moved = (dive.depth() - depth) * px;
      const speed = dive.speed();
      then = now;
      depth = dive.depth();
      g.clearRect(0, 0, w, h);
      for (const m of motes) {
        const zone = depth + (m.y - diverY) / px;
        const place = zone < 0 ? "sky" : zone < 1000 ? "soil" : zoneAt(zone);
        const wet = place === "Reactor pool" || place === "The core";
        m.a += dt * (0.6 + m.spin);
        m.x += Math.sin(m.a) * dt * 14 * m.z + (place === "sky" ? 16 * dt : 0);
        m.y += (wet ? -34 : place === "sky" ? 24 : place === "The tunnels" ? -14 : 7) * m.z * dt - moved * m.z;
        // Wraps in one go, however far a frame moved.
        m.y = ((((m.y + 40) % (h + 80)) + h + 80) % (h + 80)) - 40;
        if (m.x > w + 20) m.x = -20;
        if (m.x < -20) m.x = w + 20;
        const s = 2 + m.r * 5 * m.z;
        g.save();
        g.translate(m.x, m.y);
        if (speed > 0.12) {
          // Moving fast: everything smears into a streak.
          g.globalAlpha = Math.min(0.55, speed * 0.6);
          g.fillStyle = wet ? "#9be8ff" : "#fff";
          g.fillRect(-1, 0, 1 + m.z, 20 + speed * speed * 260 * m.z);
        } else if (wet) {
          g.globalAlpha = 0.45;
          g.strokeStyle = "#c8f5ff";
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(0, 0, s, 0, 6.3);
          g.stroke();
        } else if (place === "The tunnels") {
          g.globalAlpha = 0.05;
          g.fillStyle = "#dfe9e6";
          g.beginPath();
          g.arc(0, 0, s * 5, 0, 6.3);
          g.fill();
        } else if (place === "soil") {
          g.globalAlpha = 0.35;
          g.fillStyle = "#8a5a4a";
          g.fillRect(-s / 2, -s / 2, s, s);
        } else if (place === "sky") {
          g.rotate(m.a);
          g.globalAlpha = 0.9;
          g.fillStyle = LEAF[Math.floor(m.r * LEAF.length)]!;
          g.beginPath();
          g.ellipse(0, 0, s, s * 0.45, 0, 0, 6.3);
          g.fill();
        } else {
          g.rotate(m.a * 0.5);
          g.globalAlpha = m.r > 0.75 ? 0.55 : 0.3;
          g.fillStyle = "#fbe9c8";
          if (m.r > 0.75) g.fillRect(-s, -s * 1.3, s * 2, s * 2.6);
          else g.fillRect(-1.5, -1.5, 3, 3);
        }
        g.restore();
      }
      sparks = sparks.filter((s) => (s.life -= dt) > 0);
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt - moved * 0.5;
        s.vx *= 1 - 1.6 * dt;
        s.vy += 260 * dt;
        g.globalAlpha = Math.min(1, s.life * 1.6);
        g.fillStyle = s.color;
        g.beginPath();
        g.arc(w / 2 + s.x, diverY + s.y, s.r, 0, 6.3);
        g.fill();
      }
      g.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", size);
    };
  }, [px]);
  return <canvas ref={ref} className="particles" />;
}
