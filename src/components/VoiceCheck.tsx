"use client";
import useSignal from "./plasma/useSignal";
import { VoiceTrace } from "./FieldControls";
import { Play, Square } from "lucide-react";

export default function VoiceCheck() {
  const { mode, activate, signal, notice } = useSignal();
  const playing = mode === "speaking";
  return (
    <div className="voice-test">
      <button className="action" onClick={() => void activate("speaking")}>
        {playing ? <Square size={14} /> : <Play size={14} />}
        {playing ? "Stop sample" : "Play voice sample"}
      </button>
      {notice && <p role="alert">{notice}</p>}
      <VoiceTrace signal={signal} mode={mode} live={false} hasTrack={false} />
    </div>
  );
}
