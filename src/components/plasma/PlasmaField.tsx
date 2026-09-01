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

type VoiceState = "listening" | "processing" | "speaking";

interface PlasmaFieldProps {
  audioLevel?: number;
  voiceState?: VoiceState;
}

export default function PlasmaField({
  audioLevel = 0,
  voiceState = "listening",
}: PlasmaFieldProps) {
  const isSpeaking = voiceState === "speaking";

  // Saat Jarvis bicara, naikkan level yang dikirim ke semua efek
  // plasma yang cuma paham "audioLevel" (bukan voiceState) — jadi
  // seluruh orb ikut "berdenyut" lebih hidup walau audioLevel
  // sesaat rendah (misal jeda antar suku kata).
  const displayAudio = isSpeaking
    ? Math.min(1, audioLevel * 0.6 + 0.4)
    : audioLevel;

  return (
    <group position={[0, 0, -0.018]}>
      <PlasmaNeuralCore audioLevel={displayAudio} />
      <PlasmaSpectralField audioLevel={displayAudio} />
      <PlasmaLightSpill audioLevel={displayAudio} />
      <PlasmaVolumetricHaze audioLevel={displayAudio} />
      <PlasmaEnergyField audioLevel={displayAudio} />
      <PlasmaRibbons audioLevel={displayAudio} speaking={isSpeaking} />
      <PlasmaInnerCapture audioLevel={displayAudio} />
      <PlasmaFilaments audioLevel={displayAudio} />
      <PlasmaParticles audioLevel={displayAudio} />
      <PlasmaWaveParticles audioLevel={displayAudio} />
    </group>
  );
}