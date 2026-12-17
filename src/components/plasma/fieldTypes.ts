import type { RefObject } from "react";

export type VoiceState = "idle" | "listening" | "processing" | "speaking";
export interface Signal {
  level: number;
  bass: number;
  presence: number;
  elapsed?: number;
  duration?: number;
}
export type Tuning = {
  energy: number;
  particles: number;
  scale: number;
  wave: number;
  turbulence: number;
  rotation: number;
  bloom: number;
  violet: number;
};
export const defaults: Tuning = {
  energy: 1,
  particles: 1,
  scale: 1,
  wave: 1,
  turbulence: 1,
  rotation: 1,
  bloom: 1,
  violet: 1,
};
export type FrameStats = { fps: number; resolution: string; points: number };
export interface PlasmaFieldProps {
  voiceState: VoiceState;
  signal: RefObject<Signal>;
  tuning?: Tuning;
  onStats?: (value: FrameStats) => void;
}
