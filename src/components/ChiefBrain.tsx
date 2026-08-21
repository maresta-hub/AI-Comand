"use client";

import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import PlasmaField from "./plasma/PlasmaField";

/* =========================================================
   TYPES
========================================================= */

type VoiceState = "listening" | "processing" | "speaking";

interface ChiefBrainProps {
  audioLevel?: number;
  voiceState?: VoiceState;
}

/* =========================================================
   MAIN VISUAL
========================================================= */

function NeuralVisual({
  audioLevel = 0,
  voiceState = "listening",
}: {
  audioLevel?: number;
  voiceState?: VoiceState;
}) {
  return (
    <>
      <PlasmaField
        audioLevel={audioLevel}
        voiceState={voiceState}
      />
    </>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function ChiefBrain({
  audioLevel = 0,
  voiceState = "listening",
}: ChiefBrainProps) {
  return (
    <div
      className="
        relative
        h-full
        w-full
        overflow-hidden
        bg-[#000206]
      "
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: [
            0,
            0.75,
            4.2,
          ],
          fov: 45,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference:
            "high-performance",
        }}
      >
        <NeuralVisual
          audioLevel={audioLevel}
          voiceState={voiceState}
        />
      </Canvas>
    </div>
  );
}