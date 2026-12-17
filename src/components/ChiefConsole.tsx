"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AudioLines,
  ChevronRight,
  Cpu,
  Expand,
  FileAudio,
  Mic,
  Minimize,
  Moon,
  PanelsTopLeft,
  SlidersHorizontal,
  Play,
  X,
} from "lucide-react";
import ChiefBrain from "@/components/ChiefBrain";
import useSignal from "@/components/plasma/useSignal";
import { FieldControls, VoiceTrace } from "@/components/FieldControls";
import HealthPanel from "@/components/HealthPanel";
import { defaults, type FrameStats } from "@/components/plasma/fieldTypes";
import Link from "next/link";
import { nav } from "@/components/Routes";

const modes = [
  ["idle", "Idle", Moon],
  ["listening", "Listening", Mic],
  ["processing", "Processing", Cpu],
  ["speaking", "Speaking", AudioLines],
] as const;
const reports = {
  idle: "Standing by",
  listening: "Listening",
  processing: "Processing",
  speaking: "Speaking",
};

export default function ChiefConsole({
  presentation,
}: {
  presentation?: ReturnType<typeof useSignal>;
}) {
  const local = useSignal();
  const {
    mode,
    signal,
    activate,
    notice,
    track,
    chooseFile,
    listening,
    clip,
    recording,
  } = presentation ?? local;
  const [tuning, setTuning] = useState(defaults);
  const [stats, setStats] = useState<FrameStats | null>(null);
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState(false);
  const [panel, setPanel] = useState<"navigation" | "health" | "audio" | null>(
    null,
  );
  const stage = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !dialog.current?.open) {
        setFocus(false);
        setEditing(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function show(which: typeof panel) {
    setEditing(false);
    setPanel(which);
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
  }
  return (
    <main ref={stage} className={"console " + (focus ? "focus-mode" : "")}>
      <ChiefBrain
        voiceState={mode}
        signal={signal}
        tuning={tuning}
        onStats={setStats}
      />
      <header className="heads">
        <button
          className="brand-btn"
          onClick={() => show("navigation")}
          aria-label="Open navigation"
        >
          <span className="mark">
            <PanelsTopLeft size={18} />
          </span>
          <span>JARVIS</span>
        </button>
        <div className="instruments">
          <button
            className="health-btn"
            onClick={() => show("health")}
            aria-label="System health"
          >
            <i className="dot" /> System health <span className="sep" />{" "}
            <Activity size={17} />
          </button>
          <button
            className="tune-toggle"
            title="Field controls"
            aria-label="Field controls"
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            <SlidersHorizontal size={17} />
          </button>
        </div>
      </header>
      {editing && !focus && (
        <FieldControls
          value={tuning}
          change={setTuning}
          close={() => setEditing(false)}
        />
      )}
      <button
        className="focus-btn"
        title={focus ? "Show controls" : "Hide controls"}
        aria-label={focus ? "Show controls" : "Hide controls"}
        onClick={() => setFocus(!focus)}
      >
        {focus ? <Minimize size={17} /> : <Expand size={17} />}
      </button>
      <div className="readout" role="status" aria-live="polite">
        <VoiceTrace
          mode={mode}
          signal={signal}
          hasTrack={!!track && !recording}
          live={listening}
        />
        <span className="signal-status">{reports[mode]}</span>
        <span className="report">
          {recording
            ? "Recording core demo"
            : notice ||
              (mode === "speaking"
                ? track?.name || "Demo voice"
                : mode === "listening"
                  ? listening
                    ? "Microphone active"
                    : "Preview · microphone off"
                  : mode === "processing"
                    ? "Analyzing signal · preview"
                    : "")}
        </span>
      </div>
      <div className="controls">
        <div className="mode-bar" aria-label="Neural state">
          {modes.map(([id, label, Icon]) => (
            <button
              key={id}
              title={label}
              aria-pressed={mode === id}
              onClick={() => activate(id)}
            >
              <Icon size={15} strokeWidth={1.65} />
              <span>{label}</span>
            </button>
          ))}
          <button
            onClick={() => show("audio")}
            title="Audio source"
            aria-label="Audio source"
          >
            <FileAudio size={17} />
          </button>
        </div>
      </div>
      {recording ? (
        <button className="clip-btn" onClick={() => activate("idle")}>
          Cancel recording
        </button>
      ) : clip && !focus ? (
        <a
          className="clip-btn"
          download={"Jarvis-Core." + clip.extension}
          href={clip.url}
        >
          Save clip
        </a>
      ) : null}
      {focus && !recording && (mode === "speaking" || listening) && (
        <button className="stop-btn" onClick={() => activate("idle")}>
          Stop audio
        </button>
      )}
      <dialog
        className="drawer"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="drawer-body">
          <button className="dismiss" onClick={close} aria-label="Close">
            <X size={18} />
          </button>
          {panel === "navigation" && (
            <>
              <h2>Command center</h2>
              <Link className="nav-row" href="/review" onClick={close}>
                <Play size={16} />
                Guided demo
                <ChevronRight size={15} />
              </Link>
              <nav>
                {nav.map(([href, label, Icon]) => (
                  <Link key={href} href={href} onClick={close}>
                    <Icon size={17} />
                    {label}
                    <ChevronRight size={15} />
                  </Link>
                ))}
              </nav>
            </>
          )}
          {panel === "health" && <HealthPanel stats={stats} mode={mode} />}
          {panel === "audio" && (
            <>
              <h2>Audio source</h2>
              <p>
                Speaking reacts to the audio playing in this tab. Your files
                stay on this device.
              </p>
              <div className="source-name">
                {track?.name || "Built-in demo voice"}
              </div>
              <label className="pick">
                Choose audio file
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) chooseFile(f);
                  }}
                />
              </label>
              {track && (
                <button className="pick" onClick={() => chooseFile(null)}>
                  Use demo voice
                </button>
              )}
              <button
                className="pick"
                onClick={() => {
                  close();
                  void activate("speaking");
                }}
              >
                {mode === "speaking" ? "Stop playback" : "Play audio"}
              </button>
              <button
                className="pick"
                onClick={() => {
                  close();
                  void activate(listening ? "idle" : "listening", !listening);
                }}
              >
                {listening ? "Stop microphone" : "Listen with microphone"}
              </button>
              <p>Microphone access is optional. Your input stays local.</p>
              <button
                className="pick"
                disabled={recording}
                onClick={() => {
                  const canvas = stage.current?.querySelector("canvas");
                  if (!canvas) return;
                  close();
                  void activate("speaking", false, canvas);
                }}
              >
                Record 10s core demo
              </button>
              <p>
                Captures only the artwork and demo voice. No microphone,
                uploaded tracks or desktop content.
              </p>
            </>
          )}
        </div>
      </dialog>
    </main>
  );
}
