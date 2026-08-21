"use client";

import PlasmaNeuralCore from "./PlasmaNeuralCore";
import PlasmaSpectralField from "./PlasmaSpectralField";
import PlasmaLightSpill from "./PlasmaLightSpill";
import PlasmaVolumetricHaze from "./PlasmaVolumetricHaze";
import PlasmaEnergyField from "./PlasmaEnergyField";
import PlasmaWaveParticles from "./PlasmaWaveParticles";
import PlasmaRibbons from "./PlasmaRibbons";
import PlasmaInnerCapture from "./PlasmaInnerCapture";
import PlasmaFilaments from "./PlasmaFilaments";
import PlasmaParticles from "./PlasmaParticles";

type VoiceState =
  | "listening"
  | "processing"
  | "speaking";

interface PlasmaFieldProps {
  audioLevel?: number;
  voiceState?: VoiceState;
}

export default function PlasmaField({
  audioLevel = 0,
  voiceState = "listening",
}: PlasmaFieldProps) {
  return (
    <group
      position={[
        0,
        0,
        -0.018,
      ]}
    >
      <PlasmaNeuralCore
        audioLevel={audioLevel}
        voiceState={voiceState}
      />

      <PlasmaSpectralField
        audioLevel={audioLevel}
      />

      <PlasmaLightSpill
        audioLevel={audioLevel}
      />

      <PlasmaVolumetricHaze
        audioLevel={audioLevel}
      />

      <PlasmaEnergyField
        audioLevel={audioLevel}
      />

  <PlasmaRibbons
    audioLevel={audioLevel}
    voiceState={voiceState}
  />

      <PlasmaInnerCapture
        audioLevel={audioLevel}
      />

      <PlasmaFilaments
        audioLevel={audioLevel}
      />

      <PlasmaParticles
        audioLevel={audioLevel}
      />

      <PlasmaWaveParticles
        audioLevel={audioLevel}
      />
    </group>
  );
}