"use client";

import { Canvas } from "@react-three/fiber";
import PlasmaField from "./plasma/PlasmaField";
import type { PlasmaFieldProps } from "./plasma/fieldTypes";

export default function ChiefBrain(props: PlasmaFieldProps) {
  return (
    <div
      className="energy-stage"
      role="img"
      aria-label={`Animated neural core, ${props.voiceState}`}
    >
      <Canvas
        dpr={[0.85, 1.4]}
        gl={{
          alpha: false,
          antialias: false,
          powerPreference: "high-performance",
        }}
        fallback={
          <p className="webgl-error">
            Enable WebGL 2 to view the neural field.
          </p>
        }
      >
        <PlasmaField {...props} />
      </Canvas>
    </div>
  );
}
