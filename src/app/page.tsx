"use client";

import { useState } from "react";
import ChiefBrain from "@/components/ChiefBrain";
import { Mic, Cpu, Volume2 } from "lucide-react";

export default function Home() {
  const [voiceState, setVoiceState] = useState<"listening" | "processing" | "speaking">("listening");

  return (
    <main className="relative w-screen h-screen bg-[#020617] overflow-hidden">
      {/* 3D WebGL Fullscreen Centerpiece */}
      <ChiefBrain voiceState={voiceState} />

      {/* Top HUD Header */}
      <header className="absolute top-6 left-6 right-6 flex justify-between items-center hud-panel p-4 rounded-xl z-10">
        <div>
          <h1 className="text-xl font-bold tracking-wider text-[#00f0ff]">JARVIS // CHIEF BRAIN</h1>
          <p className="text-xs text-slate-400">System Telemetry & Voice Interaction Center</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00f0ff] animate-ping" />
          <span className="text-xs text-[#00f0ff] font-mono">CORE ONLINE</span>
        </div>
      </header>

      {/* Voice State Switcher Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 hud-panel p-2 rounded-full z-10">
        <button
          onClick={() => setVoiceState("listening")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
            voiceState === "listening" ? "bg-[#00f0ff] text-slate-950 shadow-[0_0_15px_#00f0ff]" : "text-slate-300 hover:text-white"
          }`}
        >
          <Mic className="w-4 h-4" /> LISTENING
        </button>

        <button
          onClick={() => setVoiceState("processing")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
            voiceState === "processing" ? "bg-[#8b5cf6] text-white shadow-[0_0_15px_#8b5cf6]" : "text-slate-300 hover:text-white"
          }`}
        >
          <Cpu className="w-4 h-4" /> PROCESSING
        </button>

        <button
          onClick={() => setVoiceState("speaking")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
            voiceState === "speaking" ? "bg-[#38bdf8] text-slate-950 shadow-[0_0_15px_#38bdf8]" : "text-slate-300 hover:text-white"
          }`}
        >
          <Volume2 className="w-4 h-4" /> SPEAKING
        </button>
      </div>
    </main>
  );
}