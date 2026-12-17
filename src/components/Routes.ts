import {
  Orbit,
  Network,
  ClipboardCheck,
  Wallet,
  BookOpen,
  ShieldCheck,
  AudioLines,
} from "lucide-react";
export const nav = [
  ["/", "Chief Brain", Orbit],
  ["/network", "Agent Network", Network],
  ["/approvals", "Approval Queue", ClipboardCheck],
  ["/finance", "Finance & Operations", Wallet],
  ["/knowledge", "Knowledge & Research", BookOpen],
  ["/security", "Security & Credentials", ShieldCheck],
  ["/voice", "Voice Status", AudioLines],
] as const;
