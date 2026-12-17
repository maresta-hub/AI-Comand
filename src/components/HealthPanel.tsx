import Link from "next/link";
import { ChevronRight, Radio } from "lucide-react";
import { agents, health, services, events } from "@/mocks";
import type { FrameStats, VoiceState } from "./plasma/fieldTypes";

export default function HealthPanel({
  stats,
  mode,
}: {
  stats: FrameStats | null;
  mode: VoiceState;
}) {
  return (
    <>
      <h2>System health</h2>
      <h3>Live · this tab</h3>
      <div className="readings">
        <div>
          Render rate <b>{stats ? stats.fps + " FPS" : "Sampling…"}</b>
        </div>
        <div>
          Drawing buffer <b>{stats?.resolution || "Sampling…"}</b>
        </div>
        <div>
          Voice state <b>{mode}</b>
        </div>
      </div>
      <h3>Simulated telemetry</h3>
      {health.map((m) => (
        <div key={m.label} className="vital">
          {m.label}
          <b>{m.value}</b>
          <div className="meter">
            <span style={{ width: m.level + "%" }} />
          </div>
        </div>
      ))}
      <Link className="nav-row" href="/network">
        <Radio size={17} />
        {agents.length} agents connected
        <ChevronRight size={15} />
      </Link>
      <h3>Services · simulated</h3>
      <div className="readings">
        {services.map((s) => (
          <div key={s.name}>
            {s.name}
            <b>{s.status}</b>
          </div>
        ))}
      </div>
      <h3>Event log · simulated</h3>
      <div className="readings">
        {events.map((s) => (
          <div key={s.time}>
            <time>{s.time}</time> {s.detail}
          </div>
        ))}
      </div>
    </>
  );
}
