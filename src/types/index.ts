export type VoiceState = "Listening" | "Processing" | "Speaking";
export type AgentStatus = "Online" | "Busy" | "Standby";
export interface Agent {
  id: string;
  name: string;
  role: string;
  load: number;
  status: AgentStatus;
  latency: number;
}
export interface Approval {
  id: string;
  title: string;
  agent: string;
  risk: "Low" | "Medium" | "High";
  state: "Pending" | "Approved" | "Denied";
  description: string;
}
export interface Metric {
  label: string;
  value: string;
  detail: string;
  level?: number;
}
export interface RecordRow {
  id: string;
  name: string;
  detail: string;
  status: string;
}
export interface OperationalView {
  eyebrow: string;
  title: string;
  description: string;
  metrics: Metric[];
  section: string;
  records: RecordRow[];
  trend: Trend;
  alert: { title: string; detail: string; recordId: string };
  log: LogEvent[];
}

export type ModuleKey = "finance" | "knowledge" | "security" | "voice";
export interface Trend {
  label: string;
  unit: string;
  style: "area" | "bars" | "wave";
  hourly: number[];
  weekly: number[];
}
export interface LogEvent {
  time: string;
  detail: string;
}
export interface Service {
  name: string;
  status: string;
}
export interface DashboardData {
  agents: Agent[];
  approvals: Approval[];
  health: Metric[];
  views: Record<ModuleKey, OperationalView>;
  voices: Record<
    VoiceState,
    { text: string; frequency: number; intensity: number }
  >;
  events: LogEvent[];
  services: Service[];
}
