"use client";

import { useState, useEffect } from "react";
import ChiefBrain from "@/components/ChiefBrain";
import {
  Cpu,
  Activity,
  Network,
  ClipboardCheck,
  Wallet,
  BookOpen,
  ShieldCheck,
  Mic,
  Server,
  Terminal,
  PanelLeftClose,
  PanelLeft,
  Radio,
} from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState("brain");
  const [voiceState, setVoiceState] = useState<
    "listening" | "processing" | "speaking"
  >("listening");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkScreen = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setIsCollapsed(true);
      }
    };

    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  const navigation = [
    { id: "brain", label: "Chief Brain", icon: Cpu, milestone: "M1" },
    { id: "network", label: "Agent Network", icon: Network, milestone: "M2" },
    {
      id: "approvals",
      label: "Approval Queue",
      icon: ClipboardCheck,
      milestone: "M2",
    },
    { id: "finance", label: "Finance & Ops", icon: Wallet, milestone: "M3" },
    {
      id: "knowledge",
      label: "Knowledge Base",
      icon: BookOpen,
      milestone: "M3",
    },
    {
      id: "security",
      label: "Security Sentinel",
      icon: ShieldCheck,
      milestone: "M3",
    },
    {
      id: "voice",
      label: "Voice Interface",
      icon: Mic,
      milestone: "M3",
    },
  ];

  const currentNav =
    navigation.find((item) => item.id === activeTab) || navigation[0];

  return (
    <main className="relative w-screen h-screen bg-[#020617] overflow-hidden flex font-sans bg-cyber-grid">
      {/* Scanlines Overlay */}
      <div className="absolute inset-0 scanlines z-10 pointer-events-none" />

      {/* 1. SIDEBAR NAVIGATION */}
      <aside
        className={`fixed md:relative z-40 h-full bg-[#020617]/95 md:bg-[#020617]/90 backdrop-blur-md border-r border-[#00f0ff]/15 py-4 flex flex-col shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed
            ? "-translate-x-full md:translate-x-0 md:w-16 md:px-2"
            : "w-64 px-4 translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.9)]"
        }`}
      >
        <div className="flex items-center justify-between py-3 mb-6 border-b border-[#00f0ff]/10">
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <Server className="w-5 h-5 text-[#00f0ff] animate-pulse" />
              <div>
                <h1 className="font-bold text-[#00f0ff] tracking-wider text-xs">
                  JARVIS AI
                </h1>
                <p className="text-[9px] text-slate-400 font-mono">
                  COMMAND CENTER
                </p>
              </div>
            </div>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#00f0ff] hover:bg-white/5 transition-colors mx-auto"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? (
              <PanelLeft className="w-5 h-5 text-[#00f0ff]" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (isMobile) setIsCollapsed(true);
                }}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  isCollapsed
                    ? "justify-center px-0 py-3"
                    : "justify-between px-3 py-2.5"
                } rounded-lg text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/30 shadow-[0_0_12px_rgba(0,240,255,0.15)]"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span>{item.label}</span>}
                </div>

                {!isCollapsed && (
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                      isSelected
                        ? "bg-[#00f0ff]/20 text-[#00f0ff]"
                        : "text-slate-500 bg-slate-800/60"
                    }`}
                  >
                    {item.milestone}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#00f0ff]/10 text-[10px] font-mono text-slate-400">
          {!isCollapsed ? (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] animate-ping" />
                <span>
                  STATUS:{" "}
                  <strong className="text-[#00f0ff]">ONLINE</strong>
                </span>
              </div>
              <div className="text-[9px] text-slate-500 truncate">
                NEXT.JS 16 // THREE.JS
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            </div>
          )}
        </div>
      </aside>

      {/* MOBILE TRIGGER BUTTON FOR SIDEBAR */}
      {isCollapsed && isMobile && (
        <button
          onClick={() => setIsCollapsed(false)}
          className="fixed top-3 left-3 z-30 p-2 rounded-xl bg-[#020617]/80 backdrop-blur-md border border-[#00f0ff]/30 text-[#00f0ff]"
        >
          <PanelLeft className="w-5 h-5" />
        </button>
      )}

      {/* 2. MAIN PAGE STRUCTURE */}
      <div className="flex-1 relative h-full w-full">
        {/* Visual layer only. Layout remains owned by page.tsx. */}
        <ChiefBrain voiceState={voiceState} />

        {/* TOP BAR HUD */}
        <header
          className={`absolute top-3 ${
            isMobile ? "left-14" : "left-6"
          } right-3 md:top-6 md:right-6 flex justify-between items-center hud-panel px-3 py-2 md:px-6 md:py-3.5 rounded-xl z-20`}
        >
          <div>
            <h2 className="text-[11px] md:text-base font-bold tracking-widest text-[#00f0ff] flex items-center gap-1.5 uppercase">
              <currentNav.icon className="w-3.5 h-3.5 md:w-4 md:h-4" />
              {currentNav.label}
            </h2>
            <p className="text-[9px] md:text-[11px] text-slate-400 font-mono hidden sm:block">
              {activeTab === "brain"
                ? "Core Neural Processing Unit & Active Telemetry"
                : `Active View Placeholder for ${currentNav.milestone}`}
            </p>
          </div>

          <div className="flex items-center gap-2 md:gap-6 text-[10px] md:text-xs font-mono">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] animate-ping" />
              <span className="text-[#00f0ff]">38ms</span>
            </div>
            <div className="text-slate-300 hidden sm:block">
              UPTIME: 14d 06h
            </div>
          </div>
        </header>

        {/* RIGHT TELEMETRY HUD PANEL */}
        <div className="absolute top-28 right-6 w-72 hud-panel p-4 rounded-xl z-20 space-y-4 text-xs font-mono opacity-80 hover:opacity-100 transition-opacity hidden md:block">
          <div className="text-[#00f0ff] font-bold border-b border-[#00f0ff]/20 pb-2 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            SYSTEM TELEMETRY
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span>CPU LOAD</span>
              <span className="text-[#00f0ff]">24%</span>
            </div>
            <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#00f0ff] h-full w-[24%]" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span>MEMORY USAGE</span>
              <span className="text-[#8b5cf6]">12.8 / 64 GB</span>
            </div>
            <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#8b5cf6] h-full w-[20%]" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span>ACTIVE AGENTS</span>
              <span className="text-emerald-400">9 / 9 ONLINE</span>
            </div>
            <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-400 h-full w-[100%]" />
            </div>
          </div>

          <div className="pt-2 border-t border-[#00f0ff]/10 space-y-1 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Terminal className="w-3.5 h-3.5 text-[#00f0ff]" />
              SYSTEM LOGS
            </div>
            <p className="text-[10px] text-slate-500 font-mono">
              22:41:03 Neural core initialized.
            </p>
            <p className="text-[10px] text-slate-500 font-mono">
              22:40:12 Telemetry streaming live.
            </p>
          </div>
        </div>

        {/* BOTTOM VOICE CONTROLS */}
        <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 flex items-center justify-between gap-1.5 md:gap-3 hud-panel px-3 py-2 md:px-4 md:py-2.5 rounded-full z-20 w-[88%] max-w-md shadow-[0_0_20px_rgba(0,0,0,0.8)]">
          <button
            onClick={() => setVoiceState("listening")}
            className={`flex-1 flex items-center justify-center gap-1 md:gap-2 py-1.5 md:py-2 rounded-full text-[10px] md:text-xs font-semibold transition-all whitespace-nowrap ${
              voiceState === "listening"
                ? "bg-[#00f0ff] text-slate-950 shadow-[0_0_15px_#00f0ff]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Mic className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            LISTENING
          </button>

          <button
            onClick={() => setVoiceState("processing")}
            className={`flex-1 flex items-center justify-center gap-1 md:gap-2 py-1.5 md:py-2 rounded-full text-[10px] md:text-xs font-semibold transition-all whitespace-nowrap ${
              voiceState === "processing"
                ? "bg-[#8b5cf6] text-white shadow-[0_0_15px_#8b5cf6]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Cpu className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            PROCESSING
          </button>

          <button
            onClick={() => setVoiceState("speaking")}
            className={`flex-1 flex items-center justify-center gap-1 md:gap-2 py-1.5 md:py-2 rounded-full text-[10px] md:text-xs font-semibold transition-all whitespace-nowrap ${
              voiceState === "speaking"
                ? "bg-[#38bdf8] text-slate-950 shadow-[0_0_15px_#38bdf8]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Radio className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            SPEAKING
          </button>
        </div>
      </div>
    </main>
  );
}