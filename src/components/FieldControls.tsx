"use client";

import { useEffect, useRef } from "react";
import { RotateCcw, X } from "lucide-react";
import {
  defaults,
  type Tuning,
  type Signal,
  type VoiceState,
} from "./plasma/fieldTypes";

const sliders: [keyof Tuning, string, number, number][] = [
  ["energy", "Intensity", 0.45, 1.5],
  ["particles", "Particle density", 0, 1],
  ["scale", "Core size", 0.68, 1.13],
  ["wave", "Wave amplitude", 0.3, 1.4],
  ["turbulence", "Turbulence", 0.15, 1.6],
  ["rotation", "Flow speed", 0.15, 1.8],
  ["bloom", "Glow", 0.3, 1.8],
  ["violet", "Violet accent", 0.4, 1.5],
];

export function FieldControls({
  value,
  change,
  close,
}: {
  value: Tuning;
  change: (t: Tuning) => void;
  close: () => void;
}) {
  return (
    <aside className="inspector" aria-label="Field controls">
      <header>
        <h2>Field controls</h2>
        <button onClick={close} aria-label="Close field controls">
          <X size={18} />
        </button>
      </header>
      {sliders.map(([key, label, min, max]) => (
        <label key={key}>
          <span>
            {label}
            <output>{Math.round(value[key] * 100)}%</output>
          </span>
          <input
            aria-label={label}
            type="range"
            min={min}
            max={max}
            step={0.01}
            value={value[key]}
            onChange={(e) =>
              change({ ...value, [key]: e.target.valueAsNumber })
            }
          />
        </label>
      ))}
      <button className="reset-field" onClick={() => change(defaults)}>
        <RotateCcw size={14} />
        Restore defaults
      </button>
    </aside>
  );
}

export function VoiceTrace({
  signal,
  mode,
  hasTrack,
  live,
}: {
  signal: React.RefObject<Signal>;
  mode: VoiceState;
  hasTrack: boolean;
  live: boolean;
}) {
  const line = useRef<SVGPathElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0,
      last = -1;
    const values = new Float32Array(64);
    const update = (time: number) => {
      if (time - last > 30) {
        last = time;
        const s = signal.current;
        values.copyWithin(1, 0, 63);
        values[0] = s.level;
        let path = "";
        for (let i = -63; i <= 63; i++) {
          const h = values[Math.abs(i)] * 9;
          const y =
            12 +
            (h + 0.6) *
              Math.sin(i * 0.73 + 0.3) *
              Math.exp(-Math.abs(i) * 0.024);
          path += (i === -63 ? "M" : "L") + (i + 63) * 1.5 + " " + y.toFixed(1);
        }
        line.current?.setAttribute("d", path);
        if (text.current && !hasTrack && mode === "speaking") {
          const t = s.elapsed ?? 0;
          text.current.textContent =
            t < 1.96
              ? "Systems online."
              : t < 3.71
                ? "Voice link active."
                : "Ready.";
        }
      }
      raf = requestAnimationFrame(update);
    };
    if (mode === "speaking" || live) raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [signal, mode, hasTrack, live]);
  if (mode !== "speaking" && !live) return null;
  return (
    <div className="voice-trace">
      {!hasTrack && mode === "speaking" && (
        <span ref={text}>Systems online.</span>
      )}
      <svg width="189" height="24" viewBox="0 0 189 24" aria-hidden="true">
        <path ref={line} fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
