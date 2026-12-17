"use client";
import { useState, useEffect, useRef } from "react";
import { agents } from "../mocks";
import Link from "next/link";
import { Orbit } from "lucide-react";
export default function Network() {
  const [choice, setSel] = useState(agents[0]);
  const [preview, setPreview] = useState<typeof choice | null>(null);
  const [beat, setBeat] = useState(0);
  const [paused, setPaused] = useState(false);
  const sel = preview ?? choice;
  const reading = (a: typeof choice) =>
    Math.max(
      0,
      Math.min(
        100,
        a.load +
          Math.round(
            5 * Math.sin(beat * 0.63 + Number(a.id)) * (beat === 0 ? 0 : 1),
          ),
      ),
    );
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setBeat((n) => n + 1), 2450);
    return () => clearInterval(id);
  }, [paused]);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let id = 0;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let last = -Infinity;
    function frame(t: number) {
      if (t - last < 32) {
        id = requestAnimationFrame(frame);
        return;
      }
      last = t;
      if (!c || !ctx) return;
      const w = c.clientWidth,
        h = c.clientHeight;
      const d = Math.min(devicePixelRatio, 2);
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
      }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      for (let ring = 1; ring <= 5; ring++) {
        ctx.beginPath();
        ctx.setLineDash(ring % 2 ? [1, 5] : []);
        ctx.ellipse(0, 0, w * 0.085 * ring, h * 0.09 * ring, 0, 0, Math.PI * 2);
        ctx.strokeStyle = ring === 4 ? "#345381" : "#1b345a";
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
      ctx.restore();
      const count = agents.length;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * 2 * Math.PI - Math.PI / 2,
          x = w / 2 + Math.cos(a) * w * 0.34,
          y = h / 2 + Math.sin(a) * h * 0.36;
        const selected = agents[i].id === sel.id;
        const accent = selected ? "#a5faff" : "#416dce";
        const grad = ctx.createLinearGradient(w / 2, h / 2, x, y);
        grad.addColorStop(0, selected ? "#7cebff" : "#4f78d6");
        grad.addColorStop(1, selected ? "#52eaff" : "#4c6cca50");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(x, y);
        ctx.stroke();
        const k =
          ((reduced.matches || paused ? 0 : t) *
            (selected ? 0.00043 : 0.00019) +
            i / count) %
          1;
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = accent;
        ctx.fillStyle = selected ? "#ecffff" : "#7bccff";
        ctx.beginPath();
        ctx.arc(w / 2 + (x - w / 2) * k, h / 2 + (y - h / 2) * k, 2.8, 0, 7);
        ctx.fill();
        ctx.restore();
      }
      if (!reduced.matches && !paused) id = requestAnimationFrame(frame);
    }
    const refresh = () => {
      cancelAnimationFrame(id);
      last = -Infinity;
      id = requestAnimationFrame(frame);
    };
    const resize = new ResizeObserver(refresh);
    resize.observe(c);
    reduced.addEventListener("change", refresh);
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      resize.disconnect();
      reduced.removeEventListener("change", refresh);
    };
  }, [sel.id, paused]);
  return (
    <>
      <section className="pagehead">
        <div>
          <div className="eyebrow">SYSTEM / CONNECTIONS</div>
          <h1>Agent network</h1>
          <p>Explore the nine simulated modules and their workload.</p>
        </div>
        <button className="action" onClick={() => setPaused(!paused)}>
          {paused ? "Resume simulation" : "Pause simulation"}
        </button>
      </section>
      <div className="networkgrid">
        <div className="panel network">
          <canvas ref={ref} />
          <Link href="/" className="networkcore" aria-label="Chief Brain home">
            <Orbit size={35} />
            CORE
          </Link>
          {agents.map((a, i) => {
            const angle = (i / agents.length) * Math.PI * 2 - Math.PI / 2;
            return (
              <button
                key={a.id}
                className={"node " + (a.id === sel.id ? "selected" : "")}
                style={{
                  left: 50 + Math.cos(angle) * 34 + "%",
                  top: 50 + Math.sin(angle) * 36 + "%",
                }}
                aria-label={a.name + " · " + a.status}
                aria-pressed={choice.id === a.id}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setPreview(a);
                }}
                onPointerLeave={() => setPreview(null)}
                onFocus={() => setPreview(a)}
                onBlur={() => setPreview(null)}
                onClick={() => {
                  setPreview(null);
                  setSel(a);
                }}
                title={a.role}
              >
                <small>
                  <i />
                  {a.id}
                </small>
                <strong>{a.name}</strong>
                <span>{a.status}</span>
              </button>
            );
          })}
        </div>
        <div className="panel pad">
          <div className="eyebrow">AGENT {sel.id}</div>
          <h2>{sel.name}</h2>
          <p>{sel.role}</p>
          <span className="tag">{sel.status}</span>
          <div className="health">
            <div>
              Workload<strong>{reading(sel)}%</strong>
            </div>
            <div className="bar">
              <b style={{ width: reading(sel) + "%" }} />
            </div>
          </div>
          <div className="health">
            <div>
              Latency<strong>{sel.latency} ms</strong>
            </div>
          </div>
          <h2>Connected agents</h2>
          {agents.map((a) => (
            <button
              key={a.id}
              className="agentrow"
              aria-pressed={sel.id === a.id}
              onClick={() => {
                setPreview(null);
                setSel(a);
              }}
            >
              {a.name}
              <span className="mini-meter">
                <i style={{ width: reading(a) + "%" }} />
              </span>
              <span>{reading(a)}%</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
