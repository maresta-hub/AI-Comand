import type {
  Agent,
  Approval,
  OperationalView,
  Metric,
  VoiceState,
  Service,
  LogEvent,
  DashboardData,
} from "../types";
export const health: Metric[] = [
  {
    label: "Neural throughput",
    value: "84.2%",
    detail: "Stable · 9 modules linked",
    level: 84,
  },
  {
    label: "Memory allocation",
    value: "38.6 GB",
    detail: "of 64 GB",
    level: 60,
  },
  {
    label: "Response latency",
    value: "42 ms",
    detail: "Within target",
    level: 20,
  },
];
export const voices: Record<
  VoiceState,
  { text: string; frequency: number; intensity: number }
> = {
  Listening: {
    text: "Standing by. All channels are available.",
    frequency: 1,
    intensity: 0.5,
  },
  Processing: {
    text: "Analyzing the request across connected modules.",
    frequency: 2.4,
    intensity: 1.15,
  },
  Speaking: {
    text: "Analysis complete. The system is operating normally.",
    frequency: 3.3,
    intensity: 0.85,
  },
};
export const agents: Agent[] = [
  ["01", "Orchestrator", "Coordinates operations", 71, "Busy", 32],
  ["02", "Research", "Synthesizes knowledge", 48, "Online", 38],
  ["03", "Finance", "Tracks budget signals", 23, "Online", 44],
  ["04", "Security", "Monitors permissions", 64, "Online", 18],
  ["05", "Voice", "Processes voice states", 81, "Busy", 29],
  ["06", "Memory", "Maintains context", 52, "Online", 41],
  ["07", "Planning", "Builds task plans", 36, "Online", 55],
  ["08", "Automation", "Queues workflows", 12, "Standby", 62],
  ["09", "Telemetry", "Reports system health", 44, "Online", 16],
].map(
  ([id, name, role, load, status, latency]) =>
    ({ id, name, role, load, status, latency }) as Agent,
);
export const approvals: Approval[] = [
  {
    id: "REQ-104",
    title: "Expand research index",
    agent: "Research",
    risk: "Low",
    state: "Pending",
    description: "Index the next batch of synthetic knowledge documents.",
  },
  {
    id: "REQ-105",
    title: "Increase token allocation",
    agent: "Finance",
    risk: "Medium",
    state: "Pending",
    description: "Simulate a 12% increase to the monthly allocation.",
  },
  {
    id: "REQ-106",
    title: "Rotate access token",
    agent: "Security",
    risk: "High",
    state: "Pending",
    description:
      "Simulated credential maintenance; no real credential is present.",
  },
  {
    id: "REQ-103",
    title: "Archive completed tasks",
    agent: "Orchestrator",
    risk: "Low",
    state: "Approved",
    description: "Archive demo records.",
  },
];
export const views: Record<
  "finance" | "knowledge" | "security" | "voice",
  OperationalView
> = {
  finance: {
    eyebrow: "OPERATIONS / FINANCE",
    title: "Resource management",
    description: "Track simulated costs and operational resource usage.",
    metrics: [
      {
        label: "Monthly spend",
        value: "$128.40",
        detail: "Demo budget of $250",
        level: 51,
      },
      {
        label: "Token usage",
        value: "4.8M",
        detail: "of 10M allocation",
        level: 48,
      },
      { label: "Workflows", value: "18", detail: "6 scheduled", level: 66 },
    ],
    section: "Cost centers",
    trend: {
      label: "Inference cost",
      unit: "USD",
      style: "area",
      hourly: [
        0.12, 0.08, 0.04, 0.04, 0.11, 0.17, 0.26, 0.22, 0.35, 0.29, 0.22, 0.41,
        0.31, 0.43, 0.39, 0.47, 0.36, 0.33, 0.54, 0.49, 0.34, 0.42, 0.24, 0.14,
      ],
      weekly: [2.81, 3.23, 2.49, 4.06, 4.1, 5.24, 6.95],
    },
    alert: {
      title: "Research costs under review",
      detail:
        "Research accounts for 14% of spend. Inspect the allocation before the next run.",
      recordId: "FIN-03",
    },
    log: [
      { time: "14:24", detail: "Inference budget recalculated" },
      { time: "13:50", detail: "Storage usage reconciled" },
      { time: "12:16", detail: "Research threshold reached" },
    ],
    records: [
      {
        id: "FIN-01",
        name: "Inference",
        detail: "$82.20 · 64% of spend",
        status: "Normal",
      },
      {
        id: "FIN-02",
        name: "Storage",
        detail: "$28.50 · 22% of spend",
        status: "Normal",
      },
      {
        id: "FIN-03",
        name: "Research",
        detail: "$17.70 · 14% of spend",
        status: "Review",
      },
    ],
  },
  knowledge: {
    eyebrow: "INTELLIGENCE / LIBRARY",
    title: "Knowledge & research",
    description: "Explore the simulated evidence and research index.",
    metrics: [
      {
        label: "Indexed documents",
        value: "2,408",
        detail: "24 added today",
        level: 80,
      },
      {
        label: "Search quality",
        value: "96.4%",
        detail: "Simulated relevance",
        level: 96,
      },
      {
        label: "Open research",
        value: "7",
        detail: "2 awaiting review",
        level: 28,
      },
    ],
    section: "Research index",
    trend: {
      label: "Documents indexed",
      unit: "docs",
      style: "bars",
      hourly: [
        0, 0, 1, 0, 0, 1, 0, 1, 1, 3, 2, 1, 1, 0, 0, 3, 1, 0, 2, 0, 4, 1, 1, 0,
      ],
      weekly: [14, 22, 18, 26, 12, 19, 24],
    },
    alert: {
      title: "Evaluation needs review",
      detail:
        "Review the eight evaluation documents before indexing the next batch.",
      recordId: "KN-02",
    },
    log: [
      { time: "15:03", detail: "Handbook index updated" },
      { time: "14:21", detail: "Evaluation report queued" },
      { time: "13:06", detail: "Duplicates removed" },
    ],
    records: [
      {
        id: "KN-01",
        name: "System architecture",
        detail: "Technical notes · 12 documents",
        status: "Indexed",
      },
      {
        id: "KN-02",
        name: "Model evaluation",
        detail: "Research report · 8 documents",
        status: "Review",
      },
      {
        id: "KN-03",
        name: "Operations manual",
        detail: "Handbook · 17 documents",
        status: "Indexed",
      },
    ],
  },
  security: {
    eyebrow: "CONTROL / SECURITY",
    title: "Security & credentials",
    description:
      "Review synthetic access and credential health; no real secrets are used.",
    metrics: [
      {
        label: "Security score",
        value: "98%",
        detail: "Simulated assessment",
        level: 98,
      },
      {
        label: "Active sessions",
        value: "4",
        detail: "All demo sessions",
        level: 40,
      },
      { label: "Open alerts", value: "1", detail: "Rotation due", level: 12 },
    ],
    section: "Credential inventory",
    trend: {
      label: "Access checks",
      unit: "checks",
      style: "bars",
      hourly: [
        12, 8, 7, 4, 4, 9, 13, 12, 24, 19, 22, 27, 18, 22, 17, 23, 28, 36, 25,
        15, 22, 14, 16, 12,
      ],
      weekly: [398, 350, 461, 373, 476, 507, 412],
    },
    alert: {
      title: "Voice service rotation due",
      detail:
        "A demo credential expires in three days. Review its status and request.",
      recordId: "SEC-03",
    },
    log: [
      { time: "15:24", detail: "Credential expiry flagged" },
      { time: "14:12", detail: "Research scope verified" },
      { time: "11:32", detail: "Session inventory checked" },
    ],
    records: [
      {
        id: "SEC-01",
        name: "Core access",
        detail: "Read-only scope · example credential",
        status: "Healthy",
      },
      {
        id: "SEC-02",
        name: "Research service",
        detail: "Scoped key · example credential",
        status: "Healthy",
      },
      {
        id: "SEC-03",
        name: "Voice service",
        detail: "Rotation due in 3 days · example",
        status: "Review",
      },
    ],
  },
  voice: {
    eyebrow: "INTERFACE / VOICE",
    title: "Voice channels",
    description: "Monitor simulated input, processing and output channels.",
    metrics: [
      {
        label: "Input level",
        value: "−18 dB",
        detail: "Synthetic signal",
        level: 68,
      },
      {
        label: "Round trip",
        value: "124 ms",
        detail: "Simulated latency",
        level: 25,
      },
      {
        label: "Clarity",
        value: "99.1%",
        detail: "Demo quality score",
        level: 99,
      },
    ],
    section: "Audio pipeline",
    trend: {
      label: "Signal level",
      unit: "dB",
      style: "wave",
      hourly: [
        -34, -46, -31, -18, -25, -33, -28, -24, -14, -20, -26, -32, -16, -24,
        -42, -26, -14, -12, -34, -22, -17, -38, -24, -18,
      ],
      weekly: [-24, -28, -17, -26, -30, -15, -18],
    },
    alert: {
      title: "Test the audio response",
      detail:
        "Play the built-in sample, then inspect the output and amplitude in this tab.",
      recordId: "V-03",
    },
    log: [
      { time: "16:31", detail: "Output test complete" },
      { time: "16:28", detail: "Noise floor measured" },
      { time: "16:25", detail: "Voice path initialized" },
    ],
    records: [
      {
        id: "V-01",
        name: "Input capture",
        detail: "Virtual microphone",
        status: "Ready",
      },
      {
        id: "V-02",
        name: "Speech processing",
        detail: "Mock recognition",
        status: "Ready",
      },
      {
        id: "V-03",
        name: "Output synthesis",
        detail: "Mock speech output",
        status: "Ready",
      },
    ],
  },
};

export const services: Service[] = [
  { name: "Speech output", status: "Ready" },
  { name: "Research index", status: "Syncing" },
  { name: "Agent relay", status: "Online" },
];
export const events: LogEvent[] = [
  { time: "16:32", detail: "Agent relay synchronized" },
  { time: "16:29", detail: "Research index refresh started" },
  { time: "16:24", detail: "Approval queue updated" },
];
export const dashboard: DashboardData = {
  health,
  agents,
  approvals,
  voices,
  views,
  events,
  services,
};
