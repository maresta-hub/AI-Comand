'use client';

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  GAP_VERTEX,
  GAP_FRAGMENT,
  GAP_PARTICLE_VERTEX,
  GAP_PARTICLE_FRAGMENT,
} from "./shaders/PlasmaGapShaders";

/* =========================================================
   V9.0
   ---------------------------------------------------------
   REFERENCE-DRIVEN PLASMA WRAP
   ---------------------------------------------------------
   Target:
   - Group 1 / core stays absolute and untouched.
   - Plasma wraps Groups 2, 3 and 4.
   - Four main helical plasma threads per group.
   - Threads form a shallow DNA-like braid.
   - A soft volumetric-looking particle field follows the
     same helical flow.
   - Lightning travels along the helix instead of becoming
     a separate oval.
   - Plasma stays close to the ring envelope.
========================================================= */

interface GroupConfig {
  radius: number;
  spacing: number;
  color: string;
  glow: number;
}

interface StreamConfig {
  groupIndex: number;
  localIndex: number;
  radius: number;
  offset: number;
  phase: number;
  direction: number;
  speed: number;
  turns: number;
  wave: number;
  zDepth: number;
  opacity: number;
  color: string;
  glow: number;
}

interface StreamRuntime {
  config: StreamConfig;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface ParticleRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface HotspotRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}


interface DnaMeshRuntime {
  groupIndex: number;
  strandA: THREE.Line;
  strandB: THREE.Line;
  ladder: THREE.LineSegments;
  strandGeometryA: THREE.BufferGeometry;
  strandGeometryB: THREE.BufferGeometry;
  ladderGeometry: THREE.BufferGeometry;
  strandMaterial: THREE.LineBasicMaterial;
  ladderMaterial: THREE.LineBasicMaterial;
}

interface PlasmaFabricRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface OuterRibbonRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface HorizontalHelixRuntime {
  groupIndex: number;
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface HorizontalHelixParticlesRuntime {
  groupIndex: number;
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}


interface HorizontalPlasmaBodyRuntime {
  groupIndex: number;
  strandIndex: number;
  bodyIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface HorizontalHelixMeshRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  lines: THREE.LineSegments;
}

interface HorizontalHelixGlowRuntime {
  groupIndex: number;
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
}

interface LargeSpiralRuntime {
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface LargeSpiralBodyRuntime {
  strandIndex: number;
  bodyIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface LargeSpiralParticleRuntime {
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface GapFieldRuntime {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
}

interface GapParticleRuntime {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface HorizontalTransitionParticleRuntime {
  groupIndex: number;
  strandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface PlasmaLightningRuntime {
  layerIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  lines: THREE.LineSegments;
}

interface PlasmaWaveSheetRuntime {
  bandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  line: THREE.Line;
}

interface PlasmaWaveSheetParticleRuntime {
  bandIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface PlasmaWaveSheetMeshRuntime {
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  lines: THREE.LineSegments;
}

interface HeroPlasmaRibbonRuntime {
  ribbonIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
}



interface HotspotHaloRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

interface DnaRuntime {
  groupIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
  seed: Float32Array;
}

const GROUPS: GroupConfig[] = [
  {
    radius: 0.325,
    spacing: 0.0080,
    color: "#47e9ff",
    glow: 0.98,
  },
  {
    radius: 0.610,
    spacing: 0.0190,
    color: "#5e9cff",
    glow: 0.74,
  },
  {
    radius: 0.945,
    spacing: 0.0100,
    color: "#9b5cff",
    glow: 0.68,
  },
];

const STREAM_PROFILE = [
  1.0,
  1.0,
];

const POINTS_PER_LINE = 620;
const PARTICLES_PER_GROUP = 520;
const HOTSPOTS_PER_GROUP = 4;
const HOTSPOT_PARTICLES = 120;
const DNA_MESH_POINTS = 320;
const DNA_MESH_CROSS_STRIDE = 100;

const DNA_PARTICLES_PER_GROUP = 2500;
const DNA_STRANDS = 2;
const FABRIC_PARTICLES_PER_GROUP = 3060;
const OUTER_RIBBON_PARTICLES = 820;
const HORIZONTAL_HELIX_POINTS = 420;
const HORIZONTAL_HELIX_PARTICLES = 360;
const HORIZONTAL_BODY_STRANDS = 5;
const HORIZONTAL_MESH_STEP = 20;
const HORIZONTAL_MESH_CROSS_STEP = 18;
const HORIZONTAL_GLOW_POINTS = 120;
const HORIZONTAL_FLOW_SPEED = 1.34;
const HORIZONTAL_FLOW_PULSE = 1.0;
const LARGE_SPIRAL_POINTS = 560;
const LARGE_SPIRAL_TURNS = 1.65;
const LARGE_SPIRAL_SPEED = 0.175;
const LARGE_SPIRAL_BODY_STRANDS = 20;
const LARGE_SPIRAL_PARTICLES = 300;
const GAP_PARTICLES = 300;
const GAP_CROSS_SECTIONS = 5;
const HORIZONTAL_TRANSITION_PARTICLES = 280;
const PLASMA_LIGHTNING_LINES = 0;
const PLASMA_LIGHTNING_POINTS = 28;
const PLASMA_WAVE_SHEET_BANDS = 16;
const PLASMA_WAVE_SHEET_POINTS = 420;
const PLASMA_WAVE_SHEET_PARTICLES = 140;
const PLASMA_WAVE_SHEET_CROSS_STEP = 14;
const HERO_RIBBON_POINTS = 360;
const HERO_RIBBON_WIDTH = 0.24;

/*
 * Keep plasma just outside the existing ring envelope.
 * Group 1 is never used as a target.
 */
const INNER_GUARD = 0.292;
const CORE_ABSOLUTE_CLEARANCE = 0.50;
const PLASMA_RING_ROTATION_X = -0.176709;

const PHASES = [
  0.0,
  Math.PI * 0.88,
];

const DIRECTIONS = [
  1,
  -1,
];

const LINE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  attribute float aProgress;

  varying float vProgress;
  varying float vFlicker;

  void main() {
    vProgress =
      aProgress;

    vFlicker =
      0.5 +
      0.5 *
      sin(
        aProgress * 50.0 -
        uTime * 2.4
      );

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        position,
        1.0
      );
  }
`;

const LINE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uWhite;
  uniform float uTime;
  uniform float uAudio;
  uniform float uOpacity;
  uniform float uGlow;

  varying float vProgress;
  varying float vFlicker;

  void main() {
    /*
     * Base shimmer: keeps the whole plasma alive.
     */
    float moving =
      pow(
        0.5 +
        0.5 *
        sin(
          vProgress * 58.0 +
          uTime * 1.15
        ),
        9.0
      );

    float secondary =
      pow(
        0.5 +
        0.5 *
        sin(
          vProgress * 21.0 -
          uTime * 0.72
        ),
        3.5
      );

    /*
     * Three narrow traveling hotspots.
     * Each hotspot is localized to a short section of the plasma line.
     */
    float p1 =
      fract(
        uTime * 0.085 +
        0.18
      );

    float p2 =
      fract(
        uTime * 0.072 +
        0.54
      );

    float p3 =
      fract(
        uTime * 0.101 +
        0.82
      );

    float d1 =
      min(
        abs(vProgress - p1),
        1.0 - abs(vProgress - p1)
      );

    float d2 =
      min(
        abs(vProgress - p2),
        1.0 - abs(vProgress - p2)
      );

    float d3 =
      min(
        abs(vProgress - p3),
        1.0 - abs(vProgress - p3)
      );

    float hotspot =
      exp(
        -d1 * d1 / 0.0015
      ) * 1.00
      +
      exp(
        -d2 * d2 / 0.0022
      ) * 0.82
      +
      exp(
        -d3 * d3 / 0.0018
      ) * 0.92;

    float flowHead =
      fract(
        uTime * 0.055 +
        0.12
      );

    float flowDistance =
      min(
        abs(
          vProgress -
          flowHead
        ),
        1.0 -
        abs(
          vProgress -
          flowHead
        )
      );

    float flowBand =
      exp(
        -flowDistance *
        flowDistance /
        0.022
      );

    /*
     * Group glow boosts the hotspot, not the whole line.
     * This keeps the structure visible without turning every thread
     * into a solid neon wire.
     */
    float intensity =
      0.46 +
      secondary * 0.12 +
      moving * (
        0.34 +
        uGlow * 0.28
      ) +
      vFlicker * 0.025 +
      hotspot * (
        0.42 +
        uGlow * 0.34 +
        uAudio * 0.18
      ) +
      flowBand * (
        0.24 +
        uGlow * 0.12
      );

    /*
     * The plasma should glow continuously, not pop to white.
     * Hotspots now modulate brightness only and keep the base color.
     */
    vec3 color =
      mix(
        uColor,
        uWhite,
        clamp(
          hotspot * 0.18 +
          moving * 0.04,
          0.0,
          0.24
        )
      );

    gl_FragColor =
      vec4(
        color,
        clamp(
          uOpacity *
          intensity,
          0.0,
          0.42
        )
      );
  }
`;

function createStreamConfig(
  groupIndex: number,
  localIndex: number,
): StreamConfig {
  const group =
    GROUPS[groupIndex];

  const profile =
    STREAM_PROFILE[
      localIndex
    ];

  const offsetIndex =
    localIndex === 0
      ? -1
      : 1;

  /*
   * Two broad plasma ribbons per ring group.
   * The separation is intentional: this corridor is where the
   * particle/DNA mesh will become visible.
   */
  const offset =
    offsetIndex *
    (
      groupIndex === 0
        ? 0.048
        : groupIndex === 1
          ? 0.078
          : 0.102
    );

  /*
   * Slow orbital travel. The visible shape should deform slowly,
   * not spin like a loading indicator designed by an exhausted intern.
   */
  const speedBase =
    groupIndex === 0
      ? 0.052
      : groupIndex === 1
        ? 0.038
        : 0.028;

  return {
    groupIndex,
    localIndex,
    radius:
      Math.max(
        INNER_GUARD,
        group.radius,
      ),
    offset,
    phase:
      groupIndex * 1.72 +
      PHASES[
        localIndex
      ],
    direction:
      DIRECTIONS[
        localIndex
      ],
    speed:
      speedBase *
      (
        localIndex === 2
          ? 0.88
          : localIndex === 3
            ? 1.08
            : 1.0
      ),
    turns:
      groupIndex === 0
        ? 0.92
        : groupIndex === 1
          ? 0.78
          : 0.68,
    wave:
      groupIndex === 0
        ? 0.090
        : groupIndex === 1
          ? 0.135
          : 0.165,
    zDepth:
      0.020 +
      groupIndex *
      0.008,
    opacity:
      (
        0.12 +
        profile *
        0.045
      ) *
      (
        1.00 -
        groupIndex *
        0.055
      ),
    color:
      group.color,
    glow:
      group.glow,
  };
}

function buildStream(
  config: StreamConfig,
  time: number,
  audio: number,
) {
  const positions =
    new Float32Array(
      POINTS_PER_LINE * 3,
    );

  for (
    let i = 0;
    i < POINTS_PER_LINE;
    i++
  ) {
    const progress =
      i /
      (POINTS_PER_LINE - 1);

    /*
     * Spiral/helix angle.
     * The thread stays locked to the target ring radius.
     */
    const theta =
      config.direction *
      (
        progress *
        Math.PI *
        2 *
        config.turns
      ) +
      config.phase +
      time *
      config.speed;

    /*
     * Braided motion, not a giant ellipse.
     */
    /*
     * Ring-hugging deformation:
     * most motion is angular/helix-like, with only a small
     * radial deviation so the plasma remains wrapped around
     * the target ring group.
     */
    const radialPulse =
      Math.sin(
        theta * 0.64 +
        config.phase +
        time * 0.08,
      ) *
      config.wave *
      0.88;

    const radialFine =
      Math.sin(
        theta * 1.42 -
        config.phase * 0.40 +
        time * 0.05,
      ) *
      config.wave *
      0.20;

    const lateralCross =
      Math.sin(
        theta * 0.52 +
        config.phase +
        time * 0.06,
      ) *
      config.wave *
      0.62;

    const radius =
      Math.max(
        INNER_GUARD,
        config.radius +
        config.offset +
        radialPulse +
        radialFine +
        lateralCross,
      );

    const breath =
      1.0 +
      Math.sin(
        time * 0.72 +
        config.phase,
      ) *
      0.008 +
      audio * 0.008;

    const x =
      Math.cos(theta) *
      radius *
      breath;

    const lobe =
      Math.sin(
        theta * 0.64 +
        config.phase,
      ) *
      config.wave *
      0.82;

    const wideSweep =
      Math.sin(
        theta * 0.30 +
        config.phase * 0.72,
      ) *
      config.wave *
      0.46;

    const lateralSweep =
      Math.cos(
        theta * 0.52 +
        config.phase,
      ) *
      config.wave *
      0.58;

    let y =
      Math.sin(theta) *
      radius *
      0.84 *
      breath +
      lobe +
      wideSweep +
      lateralSweep;

    let safeX = x;
    let safeY = y;

    const safeDistance =
      Math.hypot(
        safeX,
        safeY,
      );

    /*
     * ABSOLUTE CORE GUARD:
     * after every deformation, project anything that gets too close
     * back onto the protected radius. Core/Ring 1 cannot be crossed.
     */
    if (
      safeDistance <
      CORE_ABSOLUTE_CLEARANCE
    ) {
      const safeAngle =
        Math.atan2(
          safeY,
          safeX,
        );

      safeX =
        Math.cos(safeAngle) *
        CORE_ABSOLUTE_CLEARANCE;

      safeY =
        Math.sin(safeAngle) *
        CORE_ABSOLUTE_CLEARANCE;
    }

    const tangentialLift =
      Math.sin(
        theta * 0.88 +
        config.phase +
        time * 0.06,
      ) *
      config.wave *
      0.18;

    /*
     * Front/back depth makes the plasma wrap the ring.
     */
    const z =
      config.zDepth +
      tangentialLift +
      Math.sin(
        theta * 1.5 +
        config.phase,
      ) *
      (
        0.064 +
        config.groupIndex *
        0.012
      ) +
      Math.cos(
        theta * 1.8 -
        config.phase,
      ) *
      0.018;

    positions[i * 3] =
      safeX;

    positions[i * 3 + 1] =
      safeY;

    positions[i * 3 + 2] =
      z;
  }

  return positions;
}



function buildHotspotHalo(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[
      groupIndex
    ];

  const total =
    HOTSPOTS_PER_GROUP *
    18;

  const positions =
    new Float32Array(
      total * 3,
    );

  for (
    let hotspot = 0;
    hotspot < HOTSPOTS_PER_GROUP;
    hotspot++
  ) {
    const theta =
      groupIndex *
        1.45 +
      hotspot *
        Math.PI +
      time *
        (
          0.16 +
          groupIndex * 0.035
        );

    for (
      let p = 0;
      p < 18;
      p++
    ) {
      const idx =
        (
          hotspot * 18 +
          p
        );

      const jitterA =
        seed[
          idx * 2
        ];

      const jitterR =
        seed[
          idx * 2 + 1
        ];

      const angle =
        theta +
        (
          jitterA -
          0.5
        ) *
        0.42;

      const pulse =
        1.0 +
        Math.sin(
          time * 2.1 +
          p * 0.33 +
          hotspot,
        ) *
        0.18 +
        audio *
        0.10;

      const radius =
        group.radius +
        (
          jitterR -
          0.5
        ) *
        0.050 *
        pulse;

      positions[
        idx * 3
      ] =
        Math.cos(angle) *
        radius;

      positions[
        idx * 3 + 1
      ] =
        Math.sin(angle) *
        radius *
        0.96;

      positions[
        idx * 3 + 2
      ] =
        0.022 +
        Math.sin(
          angle * 1.7 +
          p,
        ) *
        (
          0.050 +
          groupIndex *
          0.008
        );
    }
  }

  return positions;
}




function buildPlasmaFabric(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[groupIndex];

  const positions =
    new Float32Array(
      FABRIC_PARTICLES_PER_GROUP * 3,
    );

  /*
   * Two ribbon strips per group.
   * The particles live close to the two existing plasma trajectories,
   * with only a small transverse spread. No filled sphere.
   */
  const turns =
    groupIndex === 0
      ? 0.92
      : groupIndex === 1
        ? 0.78
        : 0.68;

  const stripHalfWidth =
    groupIndex === 0
      ? 0.026
      : groupIndex === 1
        ? 0.038
        : 0.052;

  for (
    let i = 0;
    i < FABRIC_PARTICLES_PER_GROUP;
    i++
  ) {
    const s =
      i * 4;

    const strand =
      i % 2;

    const u =
      seed[s];

    const lateral =
      (
        seed[s + 1] -
        0.5
      );

    const jitter =
      seed[s + 2];

    const speed =
      seed[s + 3];

    const phase =
      strand === 0
        ? 0
        : Math.PI * 0.88;

    const theta =
      u *
        Math.PI *
        2 *
        turns +
      phase +
      time *
        (
          0.045 +
          groupIndex * 0.008 +
          speed * 0.016
        );

    const broadWave =
      Math.sin(
        theta * 0.64 +
        time * 0.08,
      ) *
      (
        groupIndex === 0
          ? 0.085
          : groupIndex === 1
            ? 0.120
            : 0.145
      );

    const secondaryWave =
      Math.sin(
        theta * 1.42 -
        time * 0.05 +
        strand,
      ) *
      (
        groupIndex === 0
          ? 0.018
          : groupIndex === 1
            ? 0.026
            : 0.034
      );

    const centerRadius =
      group.radius +
      (
        strand === 0
          ? -1
          : 1
      ) *
      (
        groupIndex === 0
          ? 0.048
          : groupIndex === 1
            ? 0.078
            : 0.102
      ) +
      broadWave +
      secondaryWave;

    const stripOffset =
      lateral *
      stripHalfWidth +
      (
        jitter -
        0.5
      ) *
      0.012;

    const angle =
      theta +
      lateral *
      0.12;

    const radius =
      centerRadius +
      stripOffset;

    positions[
      i * 3
    ] =
      Math.cos(angle) *
      radius;

    positions[
      i * 3 + 1
    ] =
      Math.sin(angle) *
      radius *
      0.86 +
      lateral *
      0.014;

    positions[
      i * 3 + 2
    ] =
      (
        strand === 0
          ? 1
          : -1
      ) *
      (
        0.032 +
        groupIndex * 0.006
      ) +
      Math.sin(
        theta * 1.1 +
        jitter * 2.5,
      ) *
      0.016;
  }

  return positions;
}






function buildLargeSpiral(
  strandIndex: number,
  time: number,
  audio = 0,
  speaking = 0,
) {
  const positions =
    new Float32Array(
      LARGE_SPIRAL_POINTS * 3,
    );

  const sign =
    strandIndex === 0
      ? 1
      : -1;

  const outerRadius =
    GROUPS[2].radius;

  const innerRadius =
    outerRadius *
    0.98;

  const outerReach =
    outerRadius *
    2.28;

  const verticalScale =
    0.92 *
    THREE.MathUtils.lerp(
      1.0,
      0.62,
      speaking,
    );

  const voiceGain =
    1.0 + audio * 0.16;

  for (
    let i = 0;
    i < LARGE_SPIRAL_POINTS;
    i++
  ) {
    const u =
      i /
      (LARGE_SPIRAL_POINTS - 1);

    /*
     * Open spiral: it starts as a horizontal tail, curls around the
     * outer ring, then relaxes back toward the opposite horizontal side.
     */
    const centered =
      u * 2.0 -
      1.0;

    const distance =
      Math.abs(centered);

    const spiralRadius =
      THREE.MathUtils.lerp(
        innerRadius,
        outerReach,
        THREE.MathUtils.smoothstep(
          distance,
          0.10,
          1.0,
        ),
      );

    const spiralAngle =
      centered *
      Math.PI *
      LARGE_SPIRAL_TURNS *
      2.0 +
      strandIndex *
      Math.PI +
      time *
      LARGE_SPIRAL_SPEED *
      sign;

    /*
     * The middle of the path is the tight orbital region.
     * At the extremes it becomes a long horizontal field tail.
     */
    const orbitEnvelope =
      1.0 -
      THREE.MathUtils.smoothstep(
        distance,
        0.50,
        0.96,
      );

    const tailEnvelope =
      1.0 -
      orbitEnvelope;

    const tailX =
      centered *
      outerReach *
      1.15;

    const orbitalX =
      Math.cos(
        spiralAngle,
      ) *
      spiralRadius *
      1.20;

    const orbitalY =
      Math.sin(
        spiralAngle,
      ) *
      spiralRadius *
      verticalScale;

    const broadWave =
      Math.sin(
        spiralAngle *
        1.25 +
        time *
        0.12 +
        strandIndex,
      ) *
      outerRadius *
      0.065 *
      voiceGain;

    const fineWave =
      Math.sin(
        spiralAngle *
        3.4 -
        time *
        0.08,
      ) *
      outerRadius *
      0.018 *
      voiceGain;

    let x =
      orbitalX *
      orbitEnvelope +
      tailX *
      tailEnvelope;

    let y =
      sign *
      (
        orbitalY +
        broadWave +
        fineWave
      ) *
      orbitEnvelope +
      sign *
      outerRadius *
      0.10 *
      tailEnvelope;

    /*
     * Core protection. The spiral can approach the ring stack,
     * but never enters the absolute core clearance.
     */
    const distanceFromCore =
      Math.hypot(
        x,
        y,
      );

    if (
      distanceFromCore <
      CORE_ABSOLUTE_CLEARANCE
    ) {
      const safeAngle =
        Math.atan2(
          y,
          x,
        );

      x =
        Math.cos(
          safeAngle,
        ) *
        CORE_ABSOLUTE_CLEARANCE;

      y =
        Math.sin(
          safeAngle,
        ) *
        CORE_ABSOLUTE_CLEARANCE;
    }

    const z =
      Math.sin(
        spiralAngle *
        1.05 +
        time *
        0.09,
      ) *
      0.035 +
      strandIndex *
      0.010;

    positions[i * 3] =
      x;

    positions[i * 3 + 1] =
      y;

    positions[i * 3 + 2] =
      z;
  }

  return positions;
}


function buildLargeSpiralBody(
  strandIndex: number,
  bodyIndex: number,
  time: number,
) {
  const base =
    buildLargeSpiral(
      strandIndex,
      time,
    );

  const positions =
    new Float32Array(
      base.length,
    );

  const center =
    (
      LARGE_SPIRAL_BODY_STRANDS -
      1
    ) /
    2;

  const radialOffset =
    (
      bodyIndex -
      center
    ) *
    0.0085;

  for (
    let i = 0;
    i < LARGE_SPIRAL_POINTS;
    i++
  ) {
    const x =
      base[
        i * 3
      ];

    const y =
      base[
        i * 3 + 1
      ];

    const z =
      base[
        i * 3 + 2
      ];

    const angle =
      Math.atan2(
        y,
        x,
      );

    positions[i * 3] =
      x +
      Math.cos(
        angle,
      ) *
      radialOffset;

    positions[i * 3 + 1] =
      y +
      Math.sin(
        angle,
      ) *
      radialOffset;

    positions[i * 3 + 2] =
      z +
      bodyIndex *
      0.0014;
  }

  return positions;
}

function buildLargeSpiralParticles(
  strandIndex: number,
  time: number,
  seed: Float32Array,
) {
  const base =
    buildLargeSpiral(
      strandIndex,
      time,
    );

  const positions =
    new Float32Array(
      LARGE_SPIRAL_PARTICLES * 3,
    );

  for (
    let i = 0;
    i < LARGE_SPIRAL_PARTICLES;
    i++
  ) {
    const s =
      i * 3;

    const u =
      seed[s];

    const jitter =
      seed[s + 1];

    const motion =
      seed[s + 2];

    const travel =
      (
        u +
        time *
        0.014 +
        strandIndex *
        0.04
      ) %
      1.0;

    const point =
      Math.min(
        LARGE_SPIRAL_POINTS - 1,
        Math.floor(
          travel *
          (
            LARGE_SPIRAL_POINTS -
            1
          ),
        ),
      );

    const x =
      base[
        point * 3
      ];

    const y =
      base[
        point * 3 + 1
      ];

    const z =
      base[
        point * 3 + 2
      ];

    const radial =
      (
        jitter -
        0.5
      ) *
      0.035;

    const angle =
      Math.atan2(
        y,
        x,
      );

    positions[i * 3] =
      x +
      Math.cos(
        angle,
      ) *
      radial;

    positions[i * 3 + 1] =
      y +
      Math.sin(
        angle,
      ) *
      radial;

    positions[i * 3 + 2] =
      z +
      (
        jitter -
        0.5
      ) *
      0.022 +
      Math.sin(
        time * 0.20 +
        motion * Math.PI,
      ) *
      0.004;
  }

  return positions;
}


function buildHorizontalTransitionParticles(
  groupIndex: number,
  strandIndex: number,
  time: number,
  seed: Float32Array,
) {
  const base =
    buildHorizontalHelix(
      groupIndex,
      strandIndex,
      time,
    );

  const positions =
    new Float32Array(
      HORIZONTAL_TRANSITION_PARTICLES * 3,
    );

  const ring =
    GROUPS[groupIndex];

  const span =
    ring.radius *
    (
      3.8 +
      groupIndex * 0.25
    );

  /*
   * Concentrate particles around the two join zones where the
   * horizontal field transitions into the spiral orbit.
   */
  for (
    let i = 0;
    i < HORIZONTAL_TRANSITION_PARTICLES;
    i++
  ) {
    const s =
      i * 3;

    const sideSeed =
      seed[s];

    const jitter =
      seed[s + 1];

    const motion =
      seed[s + 2];

    const side =
      sideSeed < 0.5
        ? -1
        : 1;

    const local =
      (
        jitter -
        0.5
      ) *
      0.52;

    const targetX =
      side *
      (
        span *
        (
          0.38 +
          local
        )
      );

    const nearest =
      Math.max(
        0,
        Math.min(
          HORIZONTAL_HELIX_POINTS - 1,
          Math.floor(
            (
              (
                targetX /
                (
                  span * 2
                )
              ) +
              0.5
            ) *
            (
              HORIZONTAL_HELIX_POINTS -
              1
            ),
          ),
        ),
      );

    const x =
      base[
        nearest * 3
      ];

    const y =
      base[
        nearest * 3 + 1
      ];

    const z =
      base[
        nearest * 3 + 2
      ];

    /*
     * Small cloud around the trajectory. Strongest close to the join,
     * weaker toward the far horizontal tail.
     */
    const radial =
      (
        jitter -
        0.5
      ) *
      (
        ring.radius *
        (
          0.16 +
          groupIndex *
          0.025
        )
      );

    const tangent =
      (
        motion -
        0.5
      ) *
      ring.radius *
      0.12;

    positions[i * 3] =
      x +
      tangent;

    positions[i * 3 + 1] =
      y +
      radial;

    positions[i * 3 + 2] =
      z +
      (
        jitter -
        0.5
      ) *
      0.05;
  }

  return positions;
}


function buildGapField(
  time: number,
  audio = 0,
  speaking = 0,
) {
  const a =
    buildLargeSpiral(
      0,
      time,
      audio,
      speaking,
    );

  const b =
    buildLargeSpiral(
      1,
      time,
      audio,
      speaking,
    );

  const count =
    LARGE_SPIRAL_POINTS;

  const cross =
    GAP_CROSS_SECTIONS;

  const positions =
    new Float32Array(
      count *
      cross *
      3,
    );

  const progress =
    new Float32Array(
      count *
      cross,
    );

  const across =
    new Float32Array(
      count *
      cross,
    );

  let cursor =
    0;

  for (
    let i = 0;
    i < count;
    i++
  ) {
    const p =
      i /
      (
        count - 1
      );

    const ai =
      i * 3;

    const ax =
      a[ai];

    const ay =
      a[ai + 1];

    const az =
      a[ai + 2];

    const bx =
      b[ai];

    const by =
      b[ai + 1];

    const bz =
      b[ai + 2];

    for (
      let c = 0;
      c < cross;
      c++
    ) {
      const t =
        c /
        (
          cross - 1
        );

      positions[cursor * 3] =
        THREE.MathUtils.lerp(
          ax,
          bx,
          t,
        );

      positions[
        cursor * 3 + 1
      ] =
        THREE.MathUtils.lerp(
          ay,
          by,
          t,
        );

      positions[
        cursor * 3 + 2
      ] =
        THREE.MathUtils.lerp(
          az,
          bz,
          t,
        );

      progress[cursor] =
        p;

      across[cursor] =
        t;

      cursor++;
    }
  }

  return {
    positions,
    progress,
    across,
  };
}

function buildGapParticles(
  time: number,
  audio: number,
  speaking: number,
  seed: Float32Array,
) {
  const a = buildLargeSpiral(0, time, audio, speaking);
  const b = buildLargeSpiral(1, time, audio, speaking);
  const positions = new Float32Array(GAP_PARTICLES * 3);
  for (let i = 0; i < GAP_PARTICLES; i++) {
    const s = i * 4;
    const u = (seed[s] + time * (0.008 + audio * 0.008)) % 1;
    const scaled = u * (LARGE_SPIRAL_POINTS - 1);
    const index = Math.min(LARGE_SPIRAL_POINTS - 2, Math.floor(scaled));
    const next = index + 1;
    const t = scaled - index;
    const ax = THREE.MathUtils.lerp(a[index * 3], a[next * 3], t);
    const ay = THREE.MathUtils.lerp(a[index * 3 + 1], a[next * 3 + 1], t);
    const az = THREE.MathUtils.lerp(a[index * 3 + 2], a[next * 3 + 2], t);
    const bx = THREE.MathUtils.lerp(b[index * 3], b[next * 3], t);
    const by = THREE.MathUtils.lerp(b[index * 3 + 1], b[next * 3 + 1], t);
    const bz = THREE.MathUtils.lerp(b[index * 3 + 2], b[next * 3 + 2], t);
    const rawAcross = seed[s + 1];
    const centerBias =
      0.5 +
      (
        rawAcross - 0.5
      ) *
      0.72;

    const tAcross =
      THREE.MathUtils.clamp(
        centerBias,
        0.14,
        0.86,
      );

    const jitter =
      (
        seed[s + 2] - 0.5
      ) *
      (
        0.010 +
        audio * 0.016 +
        speaking * 0.010
      );
    positions[i * 3] = THREE.MathUtils.lerp(ax, bx, tAcross) + jitter;
    positions[i * 3 + 1] = THREE.MathUtils.lerp(ay, by, tAcross) + jitter * 1.3;
    positions[i * 3 + 2] = THREE.MathUtils.lerp(az, bz, tAcross) + (seed[s + 3] - 0.5) * 0.030;
  }
  return positions;
}

function buildPlasmaLightning(
  layerIndex: number,
  time: number,
) {
  /*
   * Lightning paths are sampled from the already-valid large spiral
   * trajectory, then given a small normal perturbation. This means they
   * wrap around the same orbital field rather than becoming stray lines.
   */
  const segmentsPerLine =
    PLASMA_LIGHTNING_POINTS - 1;

  const totalSegments =
    PLASMA_LIGHTNING_LINES *
    segmentsPerLine;

  const positions =
    new Float32Array(
      totalSegments *
      2 *
      3,
    );

  let cursor = 0;

  const write =
    (
      x: number,
      y: number,
      z: number,
    ) => {
      positions[cursor++] = x;
      positions[cursor++] = y;
      positions[cursor++] = z;
    };

  for (
    let lineIndex = 0;
    lineIndex < PLASMA_LIGHTNING_LINES;
    lineIndex++
  ) {
    const sourceStrand =
      lineIndex % 2;

    const spiral =
      buildLargeSpiral(
        sourceStrand,
        time,
      );

    const start =
      (
        (
          lineIndex * 0.137 +
          layerIndex * 0.23
        ) %
        1.0
      );

    const length =
      0.28 +
      (
        lineIndex % 4
      ) *
      0.075;

    for (
      let i = 0;
      i < segmentsPerLine;
      i++
    ) {
      const u0 =
        (
          start +
          (
            i /
            (
              segmentsPerLine - 1
            )
          ) *
          length
        ) %
        1.0;

      const u1 =
        (
          start +
          (
            (i + 1) /
            (
              segmentsPerLine - 1
            )
          ) *
          length
        ) %
        1.0;

      const p0 =
        Math.min(
          LARGE_SPIRAL_POINTS - 1,
          Math.floor(
            u0 *
            (
              LARGE_SPIRAL_POINTS - 1
            ),
          ),
        );

      const p1 =
        Math.min(
          LARGE_SPIRAL_POINTS - 1,
          Math.floor(
            u1 *
            (
              LARGE_SPIRAL_POINTS - 1
            ),
          ),
        );

      const x0 =
        spiral[p0 * 3];
      const y0 =
        spiral[p0 * 3 + 1];
      const z0 =
        spiral[p0 * 3 + 2];

      const x1 =
        spiral[p1 * 3];
      const y1 =
        spiral[p1 * 3 + 1];
      const z1 =
        spiral[p1 * 3 + 2];

      const angle0 =
        Math.atan2(
          y0,
          x0,
        );

      const angle1 =
        Math.atan2(
          y1,
          x1,
        );

      const jitter0 =
        Math.sin(
          i * 4.7 +
          lineIndex * 1.83 +
          time * 0.65,
        ) *
        (
          0.028 +
          layerIndex * 0.006
        );

      const jitter1 =
        Math.sin(
          (
            i + 1
          ) * 4.7 +
          lineIndex * 1.83 +
          time * 0.65,
        ) *
        (
          0.028 +
          layerIndex * 0.006
        );

      write(
        x0 +
        Math.cos(angle0) *
        jitter0,
        y0 +
        Math.sin(angle0) *
        jitter0,
        z0 +
        Math.cos(
          i * 1.7 +
          lineIndex,
        ) *
        0.012,
      );

      write(
        x1 +
        Math.cos(angle1) *
        jitter1,
        y1 +
        Math.sin(angle1) *
        jitter1,
        z1 +
        Math.cos(
          (
            i + 1
          ) * 1.7 +
          lineIndex,
        ) *
        0.012,
      );
    }
  }

  return positions;
}


function buildPlasmaWaveSheet(
  bandIndex: number,
  time: number,
) {
  const positions =
    new Float32Array(
      PLASMA_WAVE_SHEET_POINTS * 3,
    );

  const bandCenter =
    (
      bandIndex -
      (
        PLASMA_WAVE_SHEET_BANDS -
        1
      ) /
      2
    );

  const outerRadius =
    GROUPS[2].radius;

  const span =
    outerRadius *
    5.2;

  const bandSpacing =
    outerRadius *
    0.055;

  for (
    let i = 0;
    i < PLASMA_WAVE_SHEET_POINTS;
    i++
  ) {
    const u =
      i /
      (
        PLASMA_WAVE_SHEET_POINTS -
        1
      );

    const x =
      (
        u * 2.0 -
        1.0
      ) *
      span;

    const ax =
      Math.abs(x);

    /*
     * Wide field envelope. The wave gets larger as it approaches the
     * orbital body, then relaxes into the far horizontal tails.
     */
    const envelope =
      0.20 +
      0.80 *
      Math.exp(
        -(
          x * x
        ) /
        (
          outerRadius *
          outerRadius *
          7.5
        )
      );

    const primary =
      Math.sin(
        x * 0.72 +
        time * 0.34 +
        bandIndex * 0.42,
      );

    const secondary =
      Math.sin(
        x * 1.42 -
        time * 0.22 +
        bandIndex * 0.77,
      );

    const deepFold =
      Math.sin(
        x * 0.31 +
        time * 0.12 -
        bandIndex * 0.22,
      );

    const amplitude =
      outerRadius *
      (
        0.40 +
        bandIndex *
        0.012
      ) *
      envelope;

    /*
     * Fold the wave around the outer ring without sending it through
     * the absolute core radius.
     */
    let y =
      (
        primary *
        amplitude +
        secondary *
        outerRadius *
        0.055 +
        deepFold *
        outerRadius *
        0.18
      ) +
      bandCenter *
      bandSpacing;

    const radial =
      Math.hypot(
        x,
        y,
      );

    if (
      radial <
      CORE_ABSOLUTE_CLEARANCE +
      0.08
    ) {
      const safeAngle =
        Math.atan2(
          y,
          x,
        );

      y =
        Math.sin(
          safeAngle,
        ) *
        (
          CORE_ABSOLUTE_CLEARANCE +
          0.08
        );
    }

    const z =
      Math.sin(
        x * 0.56 +
        bandIndex * 0.58 +
        time * 0.18,
      ) *
      (
        0.035 +
        bandIndex *
        0.002
      );

    positions[i * 3] =
      x;

    positions[i * 3 + 1] =
      y;

    positions[i * 3 + 2] =
      z;
  }

  return positions;
}

function buildPlasmaWaveSheetParticles(
  bandIndex: number,
  time: number,
  seed: Float32Array,
) {
  const positions =
    new Float32Array(
      PLASMA_WAVE_SHEET_PARTICLES * 3,
    );

  const base =
    buildPlasmaWaveSheet(
      bandIndex,
      time,
    );

  for (
    let i = 0;
    i < PLASMA_WAVE_SHEET_PARTICLES;
    i++
  ) {
    const s =
      i * 3;

    const u =
      (
        seed[s] +
        time *
        0.010 +
        bandIndex *
        0.006
      ) %
      1.0;

    const jitter =
      seed[s + 1];

    const depth =
      seed[s + 2];

    const point =
      Math.min(
        PLASMA_WAVE_SHEET_POINTS - 1,
        Math.floor(
          u *
          (
            PLASMA_WAVE_SHEET_POINTS -
            1
          ),
        ),
      );

    const x =
      base[
        point * 3
      ];

    const y =
      base[
        point * 3 + 1
      ];

    const z =
      base[
        point * 3 + 2
      ];

    positions[i * 3] =
      x +
      (
        jitter -
        0.5
      ) *
      0.035;

    positions[i * 3 + 1] =
      y +
      (
        jitter -
        0.5
      ) *
      0.22;

    positions[i * 3 + 2] =
      z +
      (
        depth -
        0.5
      ) *
      0.13;
  }

  return positions;
}


function buildPlasmaWaveSheetMesh(
  time: number,
) {
  const segmentPairs =
    (
      PLASMA_WAVE_SHEET_BANDS - 1
    ) *
    Math.floor(
      PLASMA_WAVE_SHEET_POINTS /
      PLASMA_WAVE_SHEET_CROSS_STEP,
    );

  const positions =
    new Float32Array(
      segmentPairs *
      2 *
      3,
    );

  let cursor = 0;

  const writePoint = (
    buffer: Float32Array,
    index: number,
  ) => {
    positions[cursor++] =
      buffer[
        index * 3
      ];

    positions[cursor++] =
      buffer[
        index * 3 + 1
      ];

    positions[cursor++] =
      buffer[
        index * 3 + 2
      ];
  };

  const bands: Float32Array[] = [];

  for (
    let bandIndex = 0;
    bandIndex <
    PLASMA_WAVE_SHEET_BANDS;
    bandIndex++
  ) {
    bands.push(
      buildPlasmaWaveSheet(
        bandIndex,
        time,
      ),
    );
  }

  /*
   * Sparse vertical cross-sections turn the parallel lines into a
   * recognizable membrane while preserving lots of negative space.
   */
  for (
    let bandIndex = 0;
    bandIndex <
    PLASMA_WAVE_SHEET_BANDS - 1;
    bandIndex++
  ) {
    const upper =
      bands[bandIndex];

    const lower =
      bands[
        bandIndex + 1
      ];

    for (
      let i = 0;
      i < PLASMA_WAVE_SHEET_POINTS;
      i += PLASMA_WAVE_SHEET_CROSS_STEP
    ) {
      writePoint(
        upper,
        i,
      );

      writePoint(
        lower,
        i,
      );
    }
  }

  return positions;
}


function buildHeroPlasmaRibbon(
  ribbonIndex: number,
  time: number,
) {
  const positions =
    new Float32Array(
      HERO_RIBBON_POINTS * 2 * 3,
    );

  const indices =
    new Uint32Array(
      (
        HERO_RIBBON_POINTS - 1
      ) *
      6,
    );

  const outerRadius =
    GROUPS[2].radius;

  const span =
    outerRadius *
    4.8;

  const halfWidth =
    outerRadius *
    HERO_RIBBON_WIDTH;

  for (
    let i = 0;
    i < HERO_RIBBON_POINTS;
    i++
  ) {
    const u =
      i /
      (
        HERO_RIBBON_POINTS -
        1
      );

    const x =
      (
        u * 2.0 -
        1.0
      ) *
      span;

    const central =
      Math.exp(
        -(
          x * x
        ) /
        (
          outerRadius *
          outerRadius *
          3.4
        )
      );

    const phase =
      x * 0.52 +
      time * 0.42 +
      ribbonIndex *
      Math.PI;

    const broad =
      Math.sin(
        phase,
      ) *
      outerRadius *
      (
        0.35 +
        0.22 *
        central
      );

    const fold =
      Math.sin(
        x * 0.23 -
        time * 0.17 +
        ribbonIndex,
      ) *
      outerRadius *
      0.14;

    const tail =
      Math.sin(
        x * 0.72 +
        time * 0.28,
      ) *
      outerRadius *
      0.055;

    const centerY =
      broad +
      fold +
      tail +
      central *
      Math.sin(
        x * 0.95 +
        time * 0.18 +
        ribbonIndex,
      ) *
      outerRadius *
      0.18;

    const width =
      halfWidth *
      (
        0.42 +
        0.58 *
        central
      ) *
      (
        0.86 +
        0.14 *
        Math.sin(
          phase * 1.7,
        )
      );

    let topY =
      centerY +
      width;

    let bottomY =
      centerY -
      width;

    const safe =
      CORE_ABSOLUTE_CLEARANCE +
      0.12;

    const topDistance =
      Math.hypot(
        x,
        topY,
      );

    if (
      topDistance <
      safe
    ) {
      topY =
        Math.sign(topY || 1) *
        safe;
    }

    const bottomDistance =
      Math.hypot(
        x,
        bottomY,
      );

    if (
      bottomDistance <
      safe
    ) {
      bottomY =
        Math.sign(bottomY || -1) *
        safe;
    }

    positions[i * 6] =
      x;

    positions[i * 6 + 1] =
      topY;

    positions[i * 6 + 2] =
      Math.sin(
        phase * 0.85,
      ) *
      0.055;

    positions[i * 6 + 3] =
      x;

    positions[i * 6 + 4] =
      bottomY;

    positions[i * 6 + 5] =
      Math.cos(
        phase * 0.85,
      ) *
      0.055;
  }

  let cursor = 0;

  for (
    let i = 0;
    i <
      HERO_RIBBON_POINTS -
      1;
    i++
  ) {
    const a =
      i * 2;
    const b =
      a + 1;
    const c =
      a + 2;
    const d =
      a + 3;

    indices[cursor++] = a;
    indices[cursor++] = b;
    indices[cursor++] = c;

    indices[cursor++] = b;
    indices[cursor++] = d;
    indices[cursor++] = c;
  }

  return {
    positions,
    indices,
  };
}

function buildHorizontalHelix(
  groupIndex: number,
  strandIndex: number,
  time: number,
) {
  const ring =
    GROUPS[groupIndex];

  const positions =
    new Float32Array(
      HORIZONTAL_HELIX_POINTS * 3,
    );

  const sign =
    strandIndex === 0
      ? 1
      : -1;

  const ringRadius =
    ring.radius *
    (
      1.10 +
      groupIndex * 0.03
    );

  const span =
    ringRadius *
    (
      3.8 +
      groupIndex * 0.25
    );

  /*
   * The central section is an orbital path around the ring.
   * Outside the ring we smoothly transition into horizontal tails.
   */
  const orbitHalfWidth =
    ringRadius *
    1.05;

  const tailWidth =
    span -
    orbitHalfWidth;

  const clearance =
    CORE_ABSOLUTE_CLEARANCE +
    groupIndex *
    0.025;

  for (
    let i = 0;
    i < HORIZONTAL_HELIX_POINTS;
    i++
  ) {
    const u =
      i /
      (
        HORIZONTAL_HELIX_POINTS -
        1
      );

    const x =
      (u * 2.0 - 1.0) *
      span;

    const ax =
      Math.abs(x);

    /*
     * 0 at the tails, 1 in the orbital zone.
     */
    const orbitWeight =
      1.0 -
      THREE.MathUtils.smoothstep(
        ax,
        orbitHalfWidth * 0.72,
        orbitHalfWidth,
      );

    /*
     * Map the central section onto an orbital angle.
     * The strand phase makes the two plasma ribbons follow
     * opposite sides of the ring rather than simply mirroring a sine.
     */
    const normalizedOrbit =
      THREE.MathUtils.clamp(
        x /
        orbitHalfWidth,
        -1,
        1,
      );

    const theta =
      (
        Math.PI -
        normalizedOrbit *
        Math.PI
      ) +
      (
        strandIndex === 0
          ? 0
          : Math.PI
      ) +
      time *
      (
        0.045 +
        groupIndex * 0.008
      );

    /*
     * Elliptical orbital radius, slightly wider horizontally.
     */
    const orbitX =
      Math.cos(theta) *
      ringRadius *
      1.18;

    const orbitY =
      Math.sin(theta) *
      ringRadius *
      0.92;

    /*
     * Horizontal tails continue outward from the orbit's
     * left/right tangent points.
     */
    const side =
      x >= 0
        ? 1
        : -1;

    const tailT =
      THREE.MathUtils.clamp(
        (
          ax -
          orbitHalfWidth *
          0.72
        ) /
        (
          tailWidth +
          orbitHalfWidth *
          0.28
        ),
        0,
        1,
      );

    const tailY =
      sign *
      (
        ringRadius *
        0.18 +
        Math.sin(
          x * 0.42 +
          time * 0.055 +
          groupIndex,
        ) *
        ring.radius *
        0.055
      );

    /*
     * Organic helical deformation on the orbital body.
     */
    const twist =
      Math.sin(
        theta *
        1.65 +
        time * 0.44 +
        groupIndex,
      ) *
      ring.radius *
      0.10;

    const ripple =
      Math.sin(
        theta *
        3.2 -
        time * 0.30,
      ) *
      ring.radius *
      0.032;

    let px =
      orbitX *
      orbitWeight +
      x *
      (
        1.0 -
        orbitWeight
      );

    let py =
      (
        orbitY +
        twist +
        ripple
      ) *
      orbitWeight +
      tailY *
      (
        1.0 -
        orbitWeight
      );

    /*
     * Keep the two orbital strands outside Ring 1 forever.
     */
    const distanceFromCore =
      Math.hypot(
        px,
        py,
      );

    if (
      distanceFromCore <
      clearance
    ) {
      const safeAngle =
        Math.atan2(
          py,
          px,
        );

      px =
        Math.cos(
          safeAngle,
        ) *
        clearance;

      py =
        Math.sin(
          safeAngle,
        ) *
        clearance;
    }

    /*
     * Small depth twist makes the orbit visibly wrap around the ring.
     */
    const pz =
      Math.sin(
        theta *
        1.65 +
        strandIndex *
        Math.PI +
        time * 0.08,
      ) *
      (
        0.030 +
        groupIndex *
        0.007
      );

    positions[i * 3] =
      px;

    positions[i * 3 + 1] =
      py;

    positions[i * 3 + 2] =
      pz;
  }

  return positions;
}


function buildHorizontalPlasmaBody(
  groupIndex: number,
  strandIndex: number,
  bodyIndex: number,
  time: number,
) {
  const base =
    buildHorizontalHelix(
      groupIndex,
      strandIndex,
      time,
    );

  const positions =
    new Float32Array(
      base.length,
    );

  const center =
    (
      HORIZONTAL_BODY_STRANDS -
      1
    ) /
    2;

  const offset =
    (
      bodyIndex -
      center
    ) *
    (
      0.009 +
      groupIndex * 0.0015
    );

  for (
    let i = 0;
    i < HORIZONTAL_HELIX_POINTS;
    i++
  ) {
    const x =
      base[
        i * 3
      ];

    const y =
      base[
        i * 3 + 1
      ];

    const z =
      base[
        i * 3 + 2
      ];

    const length =
      Math.hypot(
        x,
        y,
      );

    const safeAngle =
      Math.atan2(
        y,
        x,
      );

    /*
     * Offset the body lines radially around the orbit.
     * This is what creates a thin plasma ribbon instead of
     * five disconnected copies floating apart.
     */
    const radialX =
      Math.cos(
        safeAngle,
      ) *
      offset;

    const radialY =
      Math.sin(
        safeAngle,
      ) *
      offset;

    positions[i * 3] =
      x +
      radialX;

    positions[i * 3 + 1] =
      y +
      radialY;

    positions[i * 3 + 2] =
      z +
      bodyIndex *
      0.0015;
  }

  return positions;
}



function buildHorizontalHelixMesh(
  groupIndex: number,
  time: number,
) {
  const sampleCount =
    HORIZONTAL_HELIX_POINTS;

  const longitudinalSegments =
    Math.floor(
      (
        sampleCount - 1
      ) /
      HORIZONTAL_MESH_STEP,
    ) *
    2;

  const crossSegments =
    Math.floor(
      sampleCount /
      HORIZONTAL_MESH_CROSS_STEP,
    );

  const segmentCount =
    longitudinalSegments +
    crossSegments;

  const positions =
    new Float32Array(
      segmentCount *
      2 *
      3,
    );

  const upper =
    buildHorizontalHelix(
      groupIndex,
      0,
      time,
    );

  const lower =
    buildHorizontalHelix(
      groupIndex,
      1,
      time,
    );

  let cursor = 0;

  const writePoint =
    (
      buffer: Float32Array,
      index: number,
    ) => {
      positions[
        cursor++
      ] =
        buffer[
          index * 3
        ];

      positions[
        cursor++
      ] =
        buffer[
          index * 3 + 1
        ];

      positions[
        cursor++
      ] =
        buffer[
          index * 3 + 2
        ];
    };

  const writeSegment =
    (
      a: Float32Array,
      aIndex: number,
      b: Float32Array,
      bIndex: number,
    ) => {
      writePoint(
        a,
        aIndex,
      );

      writePoint(
        b,
        bIndex,
      );
    };

  /*
   * Longitudinal rails: very sparse, so the mesh remains a field
   * woven into the plasma rather than a continuous wire cage.
   */
  for (
    let strand = 0;
    strand < 2;
    strand++
  ) {
    const buffer =
      strand === 0
        ? upper
        : lower;

    for (
      let i = 0;
      i <
        sampleCount -
        HORIZONTAL_MESH_STEP;
      i +=
        HORIZONTAL_MESH_STEP
    ) {
      writeSegment(
        buffer,
        i,
        buffer,
        i +
          HORIZONTAL_MESH_STEP,
      );
    }
  }

  /*
   * Sparse DNA-like cross links between the two helix strands.
   * They follow the existing orbital trajectory, so nothing crosses Ring 1.
   */
  for (
    let i = 0;
    i < sampleCount;
    i += HORIZONTAL_MESH_CROSS_STEP
  ) {
    writeSegment(
      upper,
      i,
      lower,
      i,
    );
  }

  return positions;
}

function buildHorizontalHelixParticles(
  groupIndex: number,
  strandIndex: number,
  time: number,
  seed: Float32Array,
) {
  const base =
    buildHorizontalHelix(
      groupIndex,
      strandIndex,
      time,
    );

  const positions =
    new Float32Array(
      HORIZONTAL_HELIX_PARTICLES * 3,
    );

  for (
    let i = 0;
    i < HORIZONTAL_HELIX_PARTICLES;
    i++
  ) {
    const s =
      i * 3;

    const u =
      seed[s];

    const jitter =
      seed[s + 1];

    const travel =
      (
        u +
        time *
        HORIZONTAL_FLOW_SPEED *
        0.035 +
        strandIndex *
        0.08
      ) %
      1.0;

    const point =
      Math.min(
        HORIZONTAL_HELIX_POINTS - 1,
        Math.floor(
          (
            travel +
            time * 0.018
          ) %
          1.0 *
          HORIZONTAL_HELIX_POINTS
        ),
      );

    const x =
      base[
        point * 3
      ];

    const y =
      base[
        point * 3 + 1
      ];

    const z =
      base[
        point * 3 + 2
      ];

    const angle =
      Math.atan2(
        y,
        x,
      );

    const radial =
      (
        jitter -
        0.5
      ) *
      (
        0.022 +
        groupIndex *
        0.004
      );

    positions[i * 3] =
      x +
      Math.cos(
        angle,
      ) *
      radial;

    positions[i * 3 + 1] =
      y +
      Math.sin(
        angle,
      ) *
      radial;

    positions[i * 3 + 2] =
      z +
      (
        jitter -
        0.5
      ) *
      0.018;
  }

  return positions;
}

function buildOuterRibbon(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[groupIndex];

  const positions =
    new Float32Array(
      OUTER_RIBBON_PARTICLES * 3,
    );

  const turns =
    groupIndex === 1
      ? 0.72
      : 0.62;

  for (
    let i = 0;
    i < OUTER_RIBBON_PARTICLES;
    i++
  ) {
    const s =
      i * 4;

    const u =
      seed[s];

    const v =
      seed[s + 1];

    const jitter =
      seed[s + 2];

    const phase =
      v >
      0.5
        ? 0
        : Math.PI;

    /*
     * Outer membrane follows the big plasma arcs, but lives farther
     * from the core. It fades naturally through low opacity and depth.
     */
    const theta =
      u *
        Math.PI *
        2 *
        turns +
      phase +
      time *
        (
          0.035 +
          groupIndex * 0.008
        );

    const broad =
      Math.sin(
        theta * 0.58 +
        time * 0.05,
      ) *
      (
        groupIndex === 1
          ? 0.115
          : 0.145
      );

    const secondary =
      Math.sin(
        theta * 1.15 -
        time * 0.04 +
        jitter,
      ) *
      0.024;

    const sideBias =
      (
        v -
        0.5
      ) *
      (
        groupIndex === 1
          ? 0.105
          : 0.135
      );

    const radius =
      group.radius +
      0.060 +
      broad +
      secondary +
      sideBias;

    const angle =
      theta +
      (
        v -
        0.5
      ) *
      0.18;

    positions[i * 3] =
      Math.cos(angle) *
      radius;

    positions[i * 3 + 1] =
      Math.sin(angle) *
      radius *
      0.84 +
      Math.sin(
        theta * 0.60 +
        jitter,
      ) *
      0.020;

    positions[i * 3 + 2] =
      (
        v -
        0.5
      ) *
      0.10 +
      Math.sin(
        theta * 1.2 +
        jitter * 2.0,
      ) *
      0.020;
  }

  return positions;
}

function buildDnaMesh(
  groupIndex: number,
  time: number,
) {
  const group =
    GROUPS[
      groupIndex
    ];

  const strandA =
    new Float32Array(
      DNA_MESH_POINTS * 3,
    );

  const strandB =
    new Float32Array(
      DNA_MESH_POINTS * 3,
    );

  const ladderSegments =
    Math.floor(
      DNA_MESH_POINTS /
      DNA_MESH_CROSS_STRIDE,
    );

  const ladder =
    new Float32Array(
      ladderSegments * 2 * 3,
    );

  const turns =
    groupIndex === 1
      ? 2.35
      : 2.0;

  const radius =
    group.radius +
    0.012;

  for (
    let i = 0;
    i < DNA_MESH_POINTS;
    i++
  ) {
    const t =
      i /
      (DNA_MESH_POINTS - 1);

    const theta =
      t *
      Math.PI *
      2 *
      turns +
      time *
      (
        0.25 +
        groupIndex *
        0.035
      );

    const wave =
      Math.sin(
        theta * 2.2 +
        time * 0.55,
      ) *
      0.020 +
      Math.sin(
        theta * 4.0 -
        time * 0.30,
      ) *
      0.008;

    const r =
      radius +
      wave;

    const a =
      theta;

    const b =
      theta +
      Math.PI;

    const zA =
      0.044 +
      Math.sin(
        theta * 1.35 +
        time * 0.40,
      ) *
      0.060;

    const zB =
      -0.044 +
      Math.sin(
        theta * 1.35 +
        Math.PI +
        time * 0.40,
      ) *
      0.060;

    strandA[i * 3] =
      Math.cos(a) * r;
    strandA[i * 3 + 1] =
      Math.sin(a) * r * 0.96;
    strandA[i * 3 + 2] =
      zA;

    strandB[i * 3] =
      Math.cos(b) * r;
    strandB[i * 3 + 1] =
      Math.sin(b) * r * 0.96;
    strandB[i * 3 + 2] =
      zB;
  }

  let ladderIndex = 0;

  for (
    let i = 0;
    i < DNA_MESH_POINTS;
    i += DNA_MESH_CROSS_STRIDE
  ) {
    const aIndex =
      i * 3;

    ladder[
      ladderIndex * 3
    ] =
      strandA[
        aIndex
      ];

    ladder[
      ladderIndex * 3 + 1
    ] =
      strandA[
        aIndex + 1
      ];

    ladder[
      ladderIndex * 3 + 2
    ] =
      strandA[
        aIndex + 2
      ];

    ladder[
      ladderIndex * 3 + 3
    ] =
      strandB[
        aIndex
      ];

    ladder[
      ladderIndex * 3 + 4
    ] =
      strandB[
        aIndex + 1
      ];

    ladder[
      ladderIndex * 3 + 5
    ] =
      strandB[
        aIndex + 2
      ];

    ladderIndex++;
  }

  return {
    strandA,
    strandB,
    ladder,
  };
}

function buildHotspotParticles(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[
      groupIndex
    ];

  const total =
    HOTSPOTS_PER_GROUP *
    HOTSPOT_PARTICLES;

  const positions =
    new Float32Array(
      total * 3,
    );

  for (
    let hotspot = 0;
    hotspot < HOTSPOTS_PER_GROUP;
    hotspot++
  ) {
    const hotspotPhase =
      groupIndex *
        1.45 +
      hotspot *
        Math.PI +
      time *
        (
          0.16 +
          groupIndex *
          0.035
        );

    const theta =
      hotspotPhase +
      Math.sin(
        time * 0.65 +
        groupIndex,
      ) *
      0.20;

    const baseRadius =
      group.radius +
      (
        hotspot === 0
          ? 0.004
          : -0.004
      );

    for (
      let p = 0;
      p < HOTSPOT_PARTICLES;
      p++
    ) {
      const seedIndex =
        (
          hotspot *
          HOTSPOT_PARTICLES +
          p
        ) *
        2;

      const jitterAngle =
        seed[
          seedIndex
        ] *
        Math.PI *
        2;

      const jitterRadius =
        (
          seed[
            seedIndex + 1
          ] -
          0.5
        ) *
        (
          0.022 +
          (
            p /
            Math.max(
              1,
              HOTSPOT_PARTICLES - 1,
            )
          ) *
          0.020
        );

      const pulse =
        1.0 +
        Math.sin(
          time * 2.6 +
          p * 0.7 +
          hotspot,
        ) *
        0.12 +
        audio *
        0.08;

      const radius =
        baseRadius +
        jitterRadius *
        pulse;

      const localAngle =
        theta +
        jitterAngle *
        0.18;

      const x =
        Math.cos(
          localAngle,
        ) *
        radius;

      const y =
        Math.sin(
          localAngle,
        ) *
        radius *
        0.96;

      const z =
        0.028 +
        Math.sin(
          localAngle * 2.0 +
          p,
        ) *
        (
          0.035 +
          groupIndex *
          0.006
        );

      const index =
        (
          hotspot *
          HOTSPOT_PARTICLES +
          p
        ) *
        3;

      positions[
        index
      ] = x;

      positions[
        index + 1
      ] = y;

      positions[
        index + 2
      ] = z;
    }
  }

  return positions;
}

function buildParticles(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[
      groupIndex
    ];

  const positions =
    new Float32Array(
      PARTICLES_PER_GROUP * 3,
    );

  for (
    let i = 0;
    i < PARTICLES_PER_GROUP;
    i++
  ) {
    const s =
      i *
      4;

    const u =
      seed[s];

    const strand =
      seed[s + 1];

    const jitter =
      seed[s + 2];

    const speed =
      seed[s + 3];

    const angle =
      (
        u *
        Math.PI *
        2 *
        (
          groupIndex === 0
            ? 2.90
            : groupIndex === 1
              ? 2.45
              : 2.08
        )
      ) +
      (
        strand *
        Math.PI *
        2
      ) +
      time *
      speed;

    const radialJitter =
      (
        jitter -
        0.5
      ) *
      0.018;

    const ringRadius =
      Math.max(
        INNER_GUARD,
        group.radius +
        radialJitter,
      );

    const localWave =
      Math.sin(
        angle * 0.68 +
        time * 0.12,
      ) *
      0.082;

    const secondaryWave =
      Math.sin(
        angle * 1.45 -
        time * 0.08 +
        strand,
      ) *
      0.032;

    const lateralParticleWave =
      Math.cos(
        angle * 0.54 +
        strand,
      ) *
      0.044;

    const radius =
      ringRadius +
      localWave +
      secondaryWave +
      lateralParticleWave;

    const x =
      Math.cos(angle) *
      radius;

    const y =
      Math.sin(angle) *
      radius *
      0.84;

    const z =
      groupIndex *
      -0.004 +
      Math.sin(
        angle * 1.35 +
        strand,
      ) *
      0.032;

    positions[
      i * 3
    ] = x;

    positions[
      i * 3 + 1
    ] = y;

    positions[
      i * 3 + 2
    ] = z;
  }

  return positions;
}


/*
 * Reuses the same particle visual language, but arranges the particles
 * as two braided DNA rails around Group 3 and Group 4. The center-to-center
 * cross-links are implied by the paired particle positions, while the whole
 * structure stays wrapped around the existing ring envelope.
 */
function buildDnaParticles(
  groupIndex: number,
  time: number,
  audio: number,
  seed: Float32Array,
) {
  const group =
    GROUPS[groupIndex];

  const positions =
    new Float32Array(
      DNA_PARTICLES_PER_GROUP * 3,
    );

  const turns =
    groupIndex === 1
      ? 2.35
      : 1.95;

  const railRadius =
    group.radius +
    0.006;

  for (
    let i = 0;
    i < DNA_PARTICLES_PER_GROUP;
    i++
  ) {
    const s =
      i * 4;

    const u =
      seed[s];

    const jitter =
      seed[s + 1];

    const rail =
      i % 2;

    const phase =
      rail === 0
        ? 0
        : Math.PI;

    const theta =
      u *
      Math.PI *
      2 *
      turns +
      phase +
      time *
      (
        0.075 +
        groupIndex * 0.012
      );

    /*
     * Same particle field, but split into two synchronized rails.
     */
    const helix =
      Math.sin(
        theta * 2.0 +
        time * 0.65,
      ) *
      0.030;

    const secondaryHelix =
      Math.sin(
        theta * 5.0 -
        time * 0.28 +
        rail,
      ) *
      0.012;

    const micro =
      (
        jitter -
        0.5
      ) *
      0.026;

    const radius =
      railRadius +
      helix +
      secondaryHelix +
      micro;

    const x =
      Math.cos(theta) *
      radius;

    const y =
      Math.sin(theta) *
      radius *
      0.84;

    const z =
      (
        rail === 0
          ? 1
          : -1
      ) *
      (
        0.052 +
        Math.sin(
          theta * 2.0 +
          time,
        ) *
        0.018
      ) +
      groupIndex *
      0.006;

    positions[
      i * 3
    ] = x;

    positions[
      i * 3 + 1
    ] = y;

    positions[
      i * 3 + 2
    ] = z;
  }

  return positions;
}

export default function PlasmaRibbons({
  audioLevel = 0,
  speaking = false,
}: {
  audioLevel?: number;
  speaking?: boolean;
}) {
  const audioSmoothRef = useRef(0);
  const audioAttackRef = useRef(0);
  const perfTickRef = useRef(0);
  const streams =
    useMemo(() => {
      const output: StreamRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        for (
          let localIndex = 0;
          localIndex < 2;
          localIndex++
        ) {
          const config =
            createStreamConfig(
              groupIndex,
              localIndex,
            );

          const geometry =
            new THREE.BufferGeometry();

          geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(
              buildStream(
                config,
                0,
                0,
              ),
              3,
            ),
          );

          const progress =
            new Float32Array(
              POINTS_PER_LINE,
            );

          for (
            let i = 0;
            i < POINTS_PER_LINE;
            i++
          ) {
            progress[i] =
              i /
              (POINTS_PER_LINE - 1);
          }

          geometry.setAttribute(
            "aProgress",
            new THREE.BufferAttribute(
              progress,
              1,
            ),
          );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                LINE_VERTEX,

              fragmentShader:
                LINE_FRAGMENT,

              transparent:
                true,

              depthWrite:
                false,

              depthTest:
                true,

              blending:
                THREE.AdditiveBlending,

              uniforms: {
                uColor: {
                  value:
                    new THREE.Color(
                      config.color,
                    ),
                },

                uWhite: {
                  value:
                    new THREE.Color(
                      "#eaffff",
                    ),
                },

                uTime: {
                  value: 0,
                },

                uAudio: {
                  value: 0,
                },

                uOpacity: {
                  value:
                    config.opacity,
                },

                uGlow: {
                  value:
                    config.glow,
                },
              },
            });

          const line =
            new THREE.Line(
              geometry,
              material,
            );

          line.frustumCulled =
            false;

          output.push({
            config,
            geometry,
            material,
            line,
          });
        }
      }

      return output;
    }, []);


  const horizontalHelix = useMemo(() => {
    const output: HorizontalHelixRuntime[] = [];

    for (let groupIndex = 0; groupIndex < 3; groupIndex++) {
      for (let strandIndex = 0; strandIndex < 2; strandIndex++) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildHorizontalHelix(groupIndex, strandIndex, 0),
            3,
          ),
        );

        const material = new THREE.ShaderMaterial({
          vertexShader: LINE_VERTEX,
          fragmentShader: LINE_FRAGMENT,
          transparent: true,
          depthWrite: false,
          depthTest: true,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uColor: {
              value: new THREE.Color(
                groupIndex === 0
                  ? "#68eaff"
                  : groupIndex === 1
                    ? "#5e9cff"
                    : "#8f69ff",
              ),
            },
            uWhite: {
              value: new THREE.Color("#dffcff"),
            },
            uTime: { value: 0 },
            uAudio: { value: 0 },
            uOpacity: {
              value:
                groupIndex === 0
                  ? 0.12
                  : groupIndex === 1
                    ? 0.095
                    : 0.075,
            },
            uGlow: {
              value: 0.50 + groupIndex * 0.06,
            },
          },
        });

        const line = new THREE.Line(geometry, material);
        line.frustumCulled = false;

        output.push({
          groupIndex,
          strandIndex,
          geometry,
          material,
          line,
        });
      }
    }

    return output;
  }, []);




  const largeSpiralBody =
    useMemo(() => {
      const output:
        LargeSpiralBodyRuntime[] =
        [];

      for (
        let strandIndex = 0;
        strandIndex < 2;
        strandIndex++
      ) {
        for (
          let bodyIndex = 0;
          bodyIndex < LARGE_SPIRAL_BODY_STRANDS;
          bodyIndex++
        ) {
          const geometry =
            new THREE.BufferGeometry();

          geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(
              buildLargeSpiralBody(
                strandIndex,
                bodyIndex,
                0,
              ),
              3,
            ),
          );

          const material =
            new THREE.ShaderMaterial({
              transparent: true,
              depthWrite: false,
              blending:
                THREE.AdditiveBlending,
              uniforms: {
                uColor: {
                  value:
                    new THREE.Color(
                      strandIndex === 0
                        ? "#66dcff"
                        : "#8f70ff",
                    ),
                },
                uWhite: {
                  value:
                    new THREE.Color(
                      "#d9fbff",
                    ),
                },
                uTime: {
                  value: 0,
                },
                uAudio: {
                  value: 0,
                },
                uOpacity: {
                  value:
                    bodyIndex === 2
                      ? 0.095
                      : 0.042,
                },
                uGlow: {
                  value:
                    strandIndex === 0
                      ? 0.48
                      : 0.38,
                },
              },
              vertexShader:
                LINE_VERTEX,
              fragmentShader:
                LINE_FRAGMENT,
            });

          const line =
            new THREE.Line(
              geometry,
              material,
            );

          line.frustumCulled =
            false;

          output.push({
            strandIndex,
            bodyIndex,
            geometry,
            material,
            line,
          });
        }
      }

      return output;
    }, []);

  const largeSpiralParticles =
    useMemo(() => {
      const output:
        LargeSpiralParticleRuntime[] =
        [];

      for (
        let strandIndex = 0;
        strandIndex < 2;
        strandIndex++
      ) {
        const seed =
          new Float32Array(
            LARGE_SPIRAL_PARTICLES * 3,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildLargeSpiralParticles(
              strandIndex,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                strandIndex === 0
                  ? "#8fefff"
                  : "#a17bff",
              ),
            size:
              strandIndex === 0
                ? 0.006
                : 0.005,
            transparent: true,
            opacity:
              strandIndex === 0
                ? 0.095
                : 0.072,
            blending:
              THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          strandIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);


  const horizontalTransitionParticles =
    useMemo(() => {
      const output:
        HorizontalTransitionParticleRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        for (
          let strandIndex = 0;
          strandIndex < 2;
          strandIndex++
        ) {
          const seed =
            new Float32Array(
              HORIZONTAL_TRANSITION_PARTICLES * 3,
            );

          for (
            let i = 0;
            i < seed.length;
            i++
          ) {
            seed[i] =
              Math.random();
          }

          const geometry =
            new THREE.BufferGeometry();

          geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(
              buildHorizontalTransitionParticles(
                groupIndex,
                strandIndex,
                0,
                seed,
              ),
              3,
            ),
          );

          const material =
            new THREE.PointsMaterial({
              color:
                new THREE.Color(
                  groupIndex === 0
                    ? "#7cecff"
                    : groupIndex === 1
                      ? "#6baaff"
                      : "#9678ff",
                ),
              size:
                groupIndex === 0
                  ? 0.0058
                  : groupIndex === 1
                    ? 0.0050
                    : 0.0044,
              transparent: true,
              opacity:
                groupIndex === 0
                  ? 0.075
                  : groupIndex === 1
                    ? 0.058
                    : 0.044,
              blending:
                THREE.AdditiveBlending,
              depthWrite: false,
              sizeAttenuation: true,
            });

          const points =
            new THREE.Points(
              geometry,
              material,
            );

          points.frustumCulled =
            false;

          output.push({
            groupIndex,
            strandIndex,
            geometry,
            material,
            points,
            seed,
          });
        }
      }

      return output;
    }, []);




  const plasmaWaveSheetMesh =
    useMemo(() => {
      const geometry =
        new THREE.BufferGeometry();

      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(
          buildPlasmaWaveSheetMesh(
            0,
          ),
          3,
        ),
      );

      const material =
        new THREE.LineBasicMaterial({
          color:
            new THREE.Color(
              "#5fdcff",
            ),
          transparent: true,
          opacity: 0.026,
          blending:
            THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });

      const lines =
        new THREE.LineSegments(
          geometry,
          material,
        );

      lines.frustumCulled =
        false;

      return {
        geometry,
        material,
        lines,
      } satisfies
        PlasmaWaveSheetMeshRuntime;
    }, []);


  const heroPlasmaRibbons =
    useMemo(() => {
      const output:
        HeroPlasmaRibbonRuntime[] =
        [];

      for (
        let ribbonIndex = 0;
        ribbonIndex < 2;
        ribbonIndex++
      ) {
        const data =
          buildHeroPlasmaRibbon(
            ribbonIndex,
            0,
          );

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            data.positions,
            3,
          ),
        );

        geometry.setIndex(
          new THREE.BufferAttribute(
            data.indices,
            1,
          ),
        );

        const material =
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending:
              THREE.AdditiveBlending,
            uniforms: {
              uTime: { value: 0 },
              uAudio: { value: 0 },
              uColor: {
                value:
                  new THREE.Color(
                    ribbonIndex === 0
                      ? "#56dfff"
                      : "#816cff",
                  ),
              },
              uOpacity: {
                value:
                  ribbonIndex === 0
                    ? 0.045
                    : 0.030,
              },
              uGlow: {
                value:
                  ribbonIndex === 0
                    ? 0.32
                    : 0.25,
              },
            },
            vertexShader: `
              uniform float uTime;
              varying vec2 vUv;

              void main() {
                vUv =
                  uv;

                vec3 p =
                  position;

                p.z +=
                  sin(
                    position.x * 0.26 +
                    uTime * 0.42
                  ) *
                  0.020;

                gl_Position =
                  projectionMatrix *
                  modelViewMatrix *
                  vec4(p, 1.0);
              }
            `,
            fragmentShader: `
              uniform vec3 uColor;
              uniform float uOpacity;
              uniform float uAudio;

              varying vec2 vUv;

              void main() {
                float edge =
                  1.0 -
                  abs(
                    vUv.y * 2.0 -
                    1.0
                  );

                float flow =
                  0.5 +
                  0.5 *
                  sin(
                    vUv.x * 18.0 +
                    uAudio * 2.0
                  );

                float energy =
                  0.58 +
                  edge * 0.28 +
                  flow * 0.10;

                gl_FragColor =
                  vec4(
                    uColor *
                    energy,
                    uOpacity *
                    (
                      0.55 +
                      edge * 0.45
                    )
                  );
              }
            `,
          });

        const mesh =
          new THREE.Mesh(
            geometry,
            material,
          );

        mesh.frustumCulled =
          false;

        output.push({
          ribbonIndex,
          geometry,
          material,
          mesh,
        });
      }

      return output;
    }, []);

  const plasmaWaveSheet =
    useMemo(() => {
      const output:
        PlasmaWaveSheetRuntime[] =
        [];

      for (
        let bandIndex = 0;
        bandIndex <
        PLASMA_WAVE_SHEET_BANDS;
        bandIndex++
      ) {
        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildPlasmaWaveSheet(
              bandIndex,
              0,
            ),
            3,
          ),
        );

        const material =
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending:
              THREE.AdditiveBlending,
            uniforms: {
              uColor: {
                value:
                  new THREE.Color(
                    bandIndex <
                    PLASMA_WAVE_SHEET_BANDS *
                    0.58
                      ? "#67dfff"
                      : "#826fff",
                  ),
              },
              uWhite: {
                value:
                  new THREE.Color(
                    "#dffcff",
                  ),
              },
              uTime: {
                value: 0,
              },
              uAudio: {
                value: 0,
              },
              uOpacity: {
                value:
                  bandIndex ===
                  Math.floor(
                    PLASMA_WAVE_SHEET_BANDS /
                    2,
                  )
                    ? 0.050
                    : 0.028,
              },
              uGlow: {
                value:
                  0.32,
              },
            },
            vertexShader:
              LINE_VERTEX,
            fragmentShader:
              LINE_FRAGMENT,
          });

        const line =
          new THREE.Line(
            geometry,
            material,
          );

        line.frustumCulled =
          false;

        output.push({
          bandIndex,
          geometry,
          material,
          line,
        });
      }

      return output;
    }, []);

  const plasmaWaveSheetParticles =
    useMemo(() => {
      const output:
        PlasmaWaveSheetParticleRuntime[] =
        [];

      for (
        let bandIndex = 0;
        bandIndex <
        PLASMA_WAVE_SHEET_BANDS;
        bandIndex++
      ) {
        const seed =
          new Float32Array(
            PLASMA_WAVE_SHEET_PARTICLES * 3,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildPlasmaWaveSheetParticles(
              bandIndex,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                bandIndex <
                PLASMA_WAVE_SHEET_BANDS *
                0.58
                  ? "#7feaff"
                  : "#9574ff",
              ),
            size:
              0.0070,
            transparent:
              true,
            opacity:
              bandIndex ===
              Math.floor(
                PLASMA_WAVE_SHEET_BANDS /
                2,
              )
                ? 0.072
                : 0.036,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          bandIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);

  const plasmaLightning =
    useMemo(() => {
      const output:
        PlasmaLightningRuntime[] =
        [];

      for (
        let layerIndex = 0;
        layerIndex < 2;
        layerIndex++
      ) {
        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildPlasmaLightning(
              layerIndex,
              0,
            ),
            3,
          ),
        );

        const material =
          new THREE.LineBasicMaterial({
            color:
              new THREE.Color(
                layerIndex === 0
                  ? "#8defff"
                  : "#9b7cff",
              ),
            transparent:
              true,
            opacity:
              layerIndex === 0
                ? 0.125
                : 0.090,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            depthTest:
              true,
            toneMapped:
              false,
          });

        const lines =
          new THREE.LineSegments(
            geometry,
            material,
          );

        lines.frustumCulled =
          false;

        output.push({
          layerIndex,
          geometry,
          material,
          lines,
        });
      }

      return output;
    }, []);

  const gapField = useMemo(() => {
    const initial = buildGapField(0);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(initial.positions, 3));
    geometry.setAttribute("aProgress", new THREE.BufferAttribute(initial.progress, 1));
    geometry.setAttribute("aAcross", new THREE.BufferAttribute(initial.across, 1));
    const indices = new Uint32Array(
      (
        LARGE_SPIRAL_POINTS - 1
      ) *
      (
        GAP_CROSS_SECTIONS - 1
      ) *
      6,
    );

    let c = 0;

    for (
      let i = 0;
      i <
      LARGE_SPIRAL_POINTS - 1;
      i++
    ) {
      for (
        let crossIndex = 0;
        crossIndex <
        GAP_CROSS_SECTIONS - 1;
        crossIndex++
      ) {
        const a =
          i *
          GAP_CROSS_SECTIONS +
          crossIndex;

        const b =
          a + 1;

        const d =
          (
            i + 1
          ) *
          GAP_CROSS_SECTIONS +
          crossIndex;

        const e =
          d + 1;

        indices[c++] = a;
        indices[c++] = b;
        indices[c++] = d;

        indices[c++] = b;
        indices[c++] = e;
        indices[c++] = d;
      }
    }
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
        uSpeaking: { value: 0 },
        uAudioAttack: { value: 0 },
        uColor: { value: new THREE.Color("#55ddff") },
        uHot: { value: new THREE.Color("#d8fbff") },
        uIntensity: { value: 0.68 },
      },
      vertexShader: GAP_VERTEX,
      fragmentShader: GAP_FRAGMENT,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return { geometry, material, mesh } satisfies GapFieldRuntime;
  }, []);

  const gapParticles = useMemo(() => {
    const seed = new Float32Array(GAP_PARTICLES * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(buildGapParticles(0,0,0,seed), 3));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
        uSpeaking: { value: 0 },
        uColor: { value: new THREE.Color("#7feaff") },
      },
      vertexShader: GAP_PARTICLE_VERTEX,
      fragmentShader: GAP_PARTICLE_FRAGMENT,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    return { geometry, material, points, seed } satisfies GapParticleRuntime;
  }, []);

  const largeSpiral =
    useMemo(() => {
      const output:
        LargeSpiralRuntime[] =
        [];

      for (
        let strandIndex = 0;
        strandIndex < 2;
        strandIndex++
      ) {
        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildLargeSpiral(
              strandIndex,
              0,
            ),
            3,
          ),
        );

        const material =
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending:
              THREE.AdditiveBlending,
            uniforms: {
              uColor: {
                value:
                  new THREE.Color(
                    strandIndex === 0
                      ? "#65dfff"
                      : "#8d6dff",
                  ),
              },
              uWhite: {
                value:
                  new THREE.Color(
                    "#d9fbff",
                  ),
              },
              uTime: {
                value: 0,
              },
              uAudio: {
                value: 0,
              },
              uOpacity: {
                value:
                  strandIndex === 0
                    ? 0.090
                    : 0.065,
              },
              uGlow: {
                value:
                  strandIndex === 0
                    ? 0.42
                    : 0.34,
              },
            },
            vertexShader:
              LINE_VERTEX,
            fragmentShader:
              LINE_FRAGMENT,
          });

        const line =
          new THREE.Line(
            geometry,
            material,
          );

        line.frustumCulled =
          false;

        output.push({
          strandIndex,
          geometry,
          material,
          line,
        });
      }

      return output;
    }, []);

  const horizontalPlasmaBody =
    useMemo(() => {
      const output:
        HorizontalPlasmaBodyRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        for (
          let strandIndex = 0;
          strandIndex < 2;
          strandIndex++
        ) {
          for (
            let bodyIndex = 0;
            bodyIndex < HORIZONTAL_BODY_STRANDS;
            bodyIndex++
          ) {
            const geometry =
              new THREE.BufferGeometry();

            const positions =
              buildHorizontalPlasmaBody(
                groupIndex,
                strandIndex,
                bodyIndex,
                0,
              );

            geometry.setAttribute(
              "position",
              new THREE.BufferAttribute(
                positions,
                3,
              ),
            );

            const material =
              new THREE.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                blending:
                  THREE.AdditiveBlending,
                uniforms: {
                  uTime: {
                    value: 0,
                  },
                  uAudio: {
                    value: 0,
                  },
                  uColor: {
                    value:
                      new THREE.Color(
                        groupIndex === 0
                          ? "#72dfff"
                          : groupIndex === 1
                            ? "#639dff"
                            : "#8b70ff",
                      ),
                  },
                  uWhite: {
                    value:
                      new THREE.Color(
                        "#d8fbff",
                      ),
                  },
                  uOpacity: {
                    value:
                      bodyIndex === 2
                        ? 0.11
                        : 0.060,
                  },
                  uGlow: {
                    value:
                      0.40 +
                      groupIndex *
                      0.045,
                  },
                },
                vertexShader:
                  LINE_VERTEX,
                fragmentShader:
                  LINE_FRAGMENT,
              });

            const line =
              new THREE.Line(
                geometry,
                material,
              );

            line.frustumCulled =
              false;

            output.push({
              groupIndex,
              strandIndex,
              bodyIndex,
              geometry,
              material,
              line,
            });
          }
        }
      }

      return output;
    }, []);


  const horizontalHelixMesh =
    useMemo(() => {
      const output:
        HorizontalHelixMeshRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildHorizontalHelixMesh(
              groupIndex,
              0,
            ),
            3,
          ),
        );

        const material =
          new THREE.LineBasicMaterial({
            color:
              new THREE.Color(
                groupIndex === 0
                  ? "#79eaff"
                  : groupIndex === 1
                    ? "#6aabff"
                    : "#9178ff",
              ),
            transparent:
              true,
            opacity:
              groupIndex === 0
                ? 0.055
                : groupIndex === 1
                  ? 0.044
                  : 0.036,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            toneMapped:
              false,
          });

        const lines =
          new THREE.LineSegments(
            geometry,
            material,
          );

        lines.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          lines,
        });
      }

      return output;
    }, []);


  const horizontalHelixGlow =
    useMemo(() => {
      const output:
        HorizontalHelixGlowRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        for (
          let strandIndex = 0;
          strandIndex < 2;
          strandIndex++
        ) {
          const geometry =
            new THREE.BufferGeometry();

          const positions =
            new Float32Array(
              HORIZONTAL_GLOW_POINTS * 3,
            );

          geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(
              positions,
              3,
            ),
          );

          const material =
            new THREE.PointsMaterial({
              color:
                new THREE.Color(
                  groupIndex === 0
                    ? "#9cf8ff"
                    : groupIndex === 1
                      ? "#83bdff"
                      : "#ac8cff",
                ),
              size:
                groupIndex === 0
                  ? 0.012
                  : groupIndex === 1
                    ? 0.010
                    : 0.008,
              transparent:
                true,
              opacity:
                groupIndex === 0
                  ? 0.045
                  : groupIndex === 1
                    ? 0.034
                    : 0.025,
              blending:
                THREE.AdditiveBlending,
              depthWrite:
                false,
              sizeAttenuation:
                true,
            });

          const points =
            new THREE.Points(
              geometry,
              material,
            );

          points.frustumCulled =
            false;

          output.push({
            groupIndex,
            strandIndex,
            geometry,
            material,
            points,
          });
        }
      }

      return output;
    }, []);

  const horizontalHelixParticles = useMemo(() => {
    const output: HorizontalHelixParticlesRuntime[] = [];

    for (let groupIndex = 0; groupIndex < 3; groupIndex++) {
      for (let strandIndex = 0; strandIndex < 2; strandIndex++) {
        const seed = new Float32Array(
          HORIZONTAL_HELIX_PARTICLES * 3,
        );
        for (let i = 0; i < seed.length; i++) seed[i] = Math.random();

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildHorizontalHelixParticles(
              groupIndex,
              strandIndex,
              0,
              seed,
            ),
            3,
          ),
        );

        const material = new THREE.PointsMaterial({
          color: new THREE.Color(
            groupIndex === 0
              ? "#8fefff"
              : groupIndex === 1
                ? "#76b4ff"
                : "#9d79ff",
          ),
          size: groupIndex === 0 ? 0.0036 : 0.0032,
          transparent: true,
          opacity:
            groupIndex === 0
              ? 0.090
              : groupIndex === 1
                ? 0.072
                : 0.058,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
        });

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;

        output.push({
          groupIndex,
          strandIndex,
          geometry,
          material,
          points,
          seed,
        });
      }
    }

    return output;
  }, []);

  const particles =
    useMemo(() => {
      const output: ParticleRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            PARTICLES_PER_GROUP * 4,
          );

        for (
          let i = 0;
          i < PARTICLES_PER_GROUP;
          i++
        ) {
          seed[
            i * 4
          ] =
            Math.random();

          seed[
            i * 4 + 1
          ] =
            Math.random();

          seed[
            i * 4 + 2
          ] =
            Math.random();

          seed[
            i * 4 + 3
          ] =
            0.12 +
            Math.random() *
            0.28;
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildParticles(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                groupIndex === 0
                  ? "#8eefff"
                  : GROUPS[
                      groupIndex
                    ].color,
              ),
            size:
              groupIndex === 0
                ? 0.0064
                : 0.0056,
            transparent:
              true,
            opacity:
              groupIndex === 0
                ? 0.46
                : 0.38,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);


  const dnaParticles =
    useMemo(() => {
      const output: DnaRuntime[] = [];

      /*
       * Two DNA particle systems: Group 3 and Group 4.
       * Group 2 remains cleaner to preserve hierarchy.
       */
      for (
        let groupIndex = 1;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            DNA_PARTICLES_PER_GROUP * 4,
          );

        for (
          let i = 0;
          i < DNA_PARTICLES_PER_GROUP;
          i++
        ) {
          seed[i * 4] =
            Math.random();

          seed[i * 4 + 1] =
            Math.random();

          seed[i * 4 + 2] =
            Math.random();

          seed[i * 4 + 3] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildDnaParticles(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                groupIndex === 1
                  ? "#8fefff"
                  : "#a57cff",
              ),
            size:
              0.0062,
            transparent:
              true,
            opacity:
              0.28 -
              groupIndex * 0.035,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);


  const hotspotParticles =
    useMemo(() => {
      const output: HotspotRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            HOTSPOTS_PER_GROUP *
            HOTSPOT_PARTICLES *
            2,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildHotspotParticles(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                "#eaffff",
              ),
            size:
              groupIndex === 0
                ? 0.012
                : 0.010,
            transparent:
              true,
            opacity:
              groupIndex === 0
                ? 0.44
                : 0.34,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);




  const plasmaFabric =
    useMemo(() => {
      const output: PlasmaFabricRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            FABRIC_PARTICLES_PER_GROUP * 4,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildPlasmaFabric(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                groupIndex === 2
                  ? "#8d78ff"
                  : groupIndex === 1
                    ? "#69b8ff"
                    : "#8eefff",
              ),
            size:
              groupIndex === 0
                ? 0.0043
                : 0.0039,
            transparent:
              true,
            opacity:
              groupIndex === 0
                ? 0.12
                : 0.095,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);



  const outerRibbons =
    useMemo(() => {
      const output: OuterRibbonRuntime[] =
        [];

      /*
       * Only Group 3 and Group 4 get the broader outer membrane.
       * This keeps the core clean and gives the visual depth seen in
       * the reference without turning the whole center into a cloud.
       */
      for (
        let groupIndex = 1;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            OUTER_RIBBON_PARTICLES * 4,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildOuterRibbon(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                groupIndex === 1
                  ? "#59b9ff"
                  : "#8f79ff",
              ),
            size:
              groupIndex === 1
                ? 0.0045
                : 0.0040,
            transparent:
              true,
            opacity:
              groupIndex === 1
                ? 0.065
                : 0.052,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);

  const dnaMeshes =
    useMemo(() => {
      const output: DnaMeshRuntime[] =
        [];

      /*
       * The mesh is strongest around Group 3 and Group 4,
       * matching the reference where the outer plasma has the
       * clearest DNA-like lattice.
       */
      for (
        let groupIndex = 1;
        groupIndex < 3;
        groupIndex++
      ) {
        const initial =
          buildDnaMesh(
            groupIndex,
            0,
          );

        const strandGeometryA =
          new THREE.BufferGeometry();

        strandGeometryA.setAttribute(
          "position",
          new THREE.BufferAttribute(
            initial.strandA,
            3,
          ),
        );

        const strandGeometryB =
          new THREE.BufferGeometry();

        strandGeometryB.setAttribute(
          "position",
          new THREE.BufferAttribute(
            initial.strandB,
            3,
          ),
        );

        const ladderGeometry =
          new THREE.BufferGeometry();

        ladderGeometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            initial.ladder,
            3,
          ),
        );

        const strandMaterial =
          new THREE.LineBasicMaterial({
            color:
              new THREE.Color(
                GROUPS[groupIndex]
                  .color,
              ),
            transparent:
              true,
            opacity:
              0.15 -
              groupIndex * 0.016,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            toneMapped:
              false,
          });

        const ladderMaterial =
          new THREE.LineBasicMaterial({
            color:
              new THREE.Color(
                "#9cf3ff",
              ),
            transparent:
              true,
            opacity:
              0.055 -
              groupIndex * 0.008,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            toneMapped:
              false,
          });

        const strandA =
          new THREE.Line(
            strandGeometryA,
            strandMaterial,
          );

        const strandB =
          new THREE.Line(
            strandGeometryB,
            strandMaterial.clone(),
          );

        const ladder =
          new THREE.LineSegments(
            ladderGeometry,
            ladderMaterial,
          );

        strandA.frustumCulled =
          false;

        strandB.frustumCulled =
          false;

        ladder.frustumCulled =
          false;

        output.push({
          groupIndex,
          strandA,
          strandB,
          ladder,
          strandGeometryA,
          strandGeometryB,
          ladderGeometry,
          strandMaterial,
          ladderMaterial,
        });
      }

      return output;
    }, []);

  const hotspotHalos =
    useMemo(() => {
      const output: HotspotHaloRuntime[] =
        [];

      for (
        let groupIndex = 0;
        groupIndex < 3;
        groupIndex++
      ) {
        const seed =
          new Float32Array(
            HOTSPOTS_PER_GROUP *
            18 *
            2,
          );

        for (
          let i = 0;
          i < seed.length;
          i++
        ) {
          seed[i] =
            Math.random();
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(
            buildHotspotHalo(
              groupIndex,
              0,
              0,
              seed,
            ),
            3,
          ),
        );

        const material =
          new THREE.PointsMaterial({
            color:
              new THREE.Color(
                groupIndex === 0
                  ? "#bfffff"
                  : "#83a9ff",
              ),
            size:
              0.013 +
              groupIndex *
              0.0015,
            transparent:
              true,
            opacity:
              0.055 -
              groupIndex *
              0.008,
            blending:
              THREE.AdditiveBlending,
            depthWrite:
              false,
            sizeAttenuation:
              true,
          });

        const points =
          new THREE.Points(
            geometry,
            material,
          );

        points.frustumCulled =
          false;

        output.push({
          groupIndex,
          geometry,
          material,
          points,
          seed,
        });
      }

      return output;
    }, []);

  useFrame((state) => {
    const time =
      state.clock.getElapsedTime();

    const rawAudio = THREE.MathUtils.clamp(audioLevel, 0, 1);
    const previousAudio = audioSmoothRef.current;
    const smoothRate = rawAudio > previousAudio ? 0.22 : 0.075;
    const audio = previousAudio + (rawAudio - previousAudio) * smoothRate;
    audioSmoothRef.current = audio;
    const attack = Math.max(0, audio - previousAudio);
    audioAttackRef.current = audioAttackRef.current * 0.82 + attack * 0.18;
    const audioAttack = audioAttackRef.current;
    const speakingValue = speaking ? 1 : 0;
    const voicePulse = speakingValue * (0.72 + audio * 0.44 + audioAttack * 1.10);
    perfTickRef.current += 1;
    const tick = perfTickRef.current;
    const updateMedium = tick % 2 === 0;
    const updateHeavy = tick % 4 === 0;



    horizontalHelixMesh.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildHorizontalHelixMesh(
            runtime.groupIndex,
            time,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.055
              : runtime.groupIndex === 1
                ? 0.044
                : 0.036
          ) *
          (
            0.98 +
            0.05 *
            Math.sin(
              time *
              0.65 +
              runtime.groupIndex,
            ) +
            audio *
            0.06
          );
      },
    );



    if (updateMedium) largeSpiralBody.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildLargeSpiralBody(
            runtime.strandIndex,
            runtime.bodyIndex,
            time,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.uniforms
          .uTime.value =
          time *
          0.74;

        runtime.material.uniforms
          .uAudio.value =
          audio * 0.12;
      },
    );

    if (updateMedium) largeSpiralParticles.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildLargeSpiralParticles(
            runtime.strandIndex,
            time,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.opacity =
          (
            runtime.strandIndex === 0
              ? 0.075
              : 0.056
          ) *
          (
            1.0 +
            audio * 0.08
          );
      },
    );


    if (updateMedium) horizontalTransitionParticles.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildHorizontalTransitionParticles(
            runtime.groupIndex,
            runtime.strandIndex,
            time,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        /*
         * Persistent veil. Audio only adds a subtle lift later.
         */
        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.080
              : runtime.groupIndex === 1
                ? 0.062
                : 0.048
          ) *
          (
            1.0 +
            audio * 0.10
          );
      },
    );




    {
      const attribute =
        plasmaWaveSheetMesh.geometry
          .getAttribute(
            "position",
          ) as THREE.BufferAttribute;

      attribute.copyArray(
        buildPlasmaWaveSheetMesh(
          time,
        ),
      );

      attribute.needsUpdate =
        true;

      plasmaWaveSheetMesh.material
        .opacity =
        0.028 +
        audio * 0.008;
    }


    heroPlasmaRibbons.forEach(
      (runtime) => {
        const data =
          buildHeroPlasmaRibbon(
            runtime.ribbonIndex,
            time,
          );

        const speakingCompression =
          1.0 -
          speakingValue *
          (
            0.20 +
            audio * 0.08
          );

        for (
          let i = 0;
          i < data.positions.length;
          i += 3
        ) {
          data.positions[i + 1] *=
            speakingCompression;
        }

        const position =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        position.copyArray(
          data.positions,
        );

        position.needsUpdate =
          true;

        runtime.material.uniforms
          .uTime.value =
          time *
          0.90;

        runtime.material.uniforms
          .uAudio.value =
          audio * 0.30 +
          voicePulse * 0.42;
      },
    );

    if (false) plasmaWaveSheet.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildPlasmaWaveSheet(
            runtime.bandIndex,
            time,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.uniforms
          .uTime.value =
          time *
          0.92;

        runtime.material.uniforms
          .uAudio.value =
          audio * 0.12;
      },
    );

    if (false) plasmaWaveSheetParticles.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildPlasmaWaveSheetParticles(
            runtime.bandIndex,
            time,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.opacity =
          (
            runtime.bandIndex ===
            Math.floor(
              PLASMA_WAVE_SHEET_BANDS /
              2,
            )
              ? 0.058
              : 0.030
          ) *
          (
            1.0 +
            audio * 0.08
          );
      },
    );

    {
      if (updateMedium) {
        const data =
          buildGapField(
            time,
            audio,
            speakingValue,
          );

        const position =
          gapField.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        position.copyArray(
          data.positions,
        );

        position.needsUpdate =
          true;
      }

      gapField.material.uniforms
        .uTime.value =
        time;

      gapField.material.uniforms
        .uAudio.value =
        audio;

      gapField.material.uniforms
        .uSpeaking.value =
        speakingValue;

      gapField.material.uniforms
        .uAudioAttack.value =
        audioAttack;

      gapField.material.uniforms
        .uIntensity.value =
        0.58 +
        audio * 0.20 +
        audioAttack * 0.22 +
        voicePulse * 0.28;

      if (updateHeavy) {
        const position =
          gapParticles.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        position.copyArray(
          buildGapParticles(
            time,
            audio,
            speakingValue,
            gapParticles.seed,
          ),
        );

        position.needsUpdate =
          true;
      }

      gapParticles.material.uniforms
        .uTime.value =
        time;

      gapParticles.material.uniforms
        .uAudio.value =
        audio;

      gapParticles.material.uniforms
        .uSpeaking.value =
        speakingValue;
    }

    if (false) plasmaLightning.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildPlasmaLightning(
            runtime.layerIndex,
            time,
          ),
        );

        attribute.needsUpdate =
          true;

        /*
         * Continuous lightning: subtle temporal breathing, never a flash.
         */
        runtime.material.opacity =
          (
            runtime.layerIndex === 0
              ? 0.062
              : 0.046
          ) *
          (
            0.98 +
            0.08 *
            Math.sin(
              time *
              1.10 +
              runtime.layerIndex,
            ) +
            audio * 0.16
          );
      },
    );

    largeSpiral.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildLargeSpiral(
            runtime.strandIndex,
            time,
            audio,
            speakingValue,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.uniforms
          .uTime.value =
          time *
          0.62;

        runtime.material.uniforms
          .uAudio.value =
          audio * 0.14;
      },
    );

    if (updateMedium) horizontalPlasmaBody.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildHorizontalPlasmaBody(
            runtime.groupIndex,
            runtime.strandIndex,
            runtime.bodyIndex,
            time,
          ),
        );

        attribute.needsUpdate =
          true;

        runtime.material.uniforms
          .uTime.value =
          time *
          0.88;

        runtime.material.uniforms
          .uAudio.value =
          audio * 0.16;
      },
    );

    horizontalHelix.forEach((runtime) => {
      const attribute =
        runtime.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;

      const data =
        buildHorizontalHelix(
          runtime.groupIndex,
          runtime.strandIndex,
          time,
        );

      const speakingCompression =
        1.0 -
        speakingValue *
        (
          0.30 +
          Math.min(
            audio * 0.10,
            0.10,
          )
        );

      const liveAmplitude =
        1.0 +
        audio * 0.08;

      for (
        let i = 0;
        i < data.length;
        i += 3
      ) {
        data[i + 1] *=
          speakingCompression *
          liveAmplitude;
      }

      attribute.copyArray(
        data,
      );

      attribute.needsUpdate =
        true;

      runtime.material.uniforms.uTime.value =
        time *
        1.10;

      runtime.material.uniforms.uAudio.value =
        audio * 0.24 +
        voicePulse * 0.36;
    });


    if (updateMedium) horizontalHelixGlow.forEach(
      (runtime) => {
        const helix =
          buildHorizontalHelix(
            runtime.groupIndex,
            runtime.strandIndex,
            time,
          );

        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        const target =
          attribute.array as Float32Array;

        for (
          let i = 0;
          i < HORIZONTAL_GLOW_POINTS;
          i++
        ) {
          const sourceIndex =
            Math.min(
              HORIZONTAL_HELIX_POINTS - 1,
              Math.floor(
                (
                  i /
                  (
                    HORIZONTAL_GLOW_POINTS -
                    1
                  )
                ) *
                (
                  HORIZONTAL_HELIX_POINTS -
                  1
                ),
              ),
            );

          target[i * 3] =
            helix[
              sourceIndex * 3
            ];

          target[i * 3 + 1] =
            helix[
              sourceIndex * 3 + 1
            ];

          target[i * 3 + 2] =
            helix[
              sourceIndex * 3 + 2
            ];
        }

        attribute.needsUpdate =
          true;

        /*
         * Persistent body, moving pulse. The glow never disappears;
         * only its strength breathes gently.
         */
        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.065
              : runtime.groupIndex === 1
                ? 0.050
                : 0.038
          ) *
          (
            1.0 +
            0.04 *
            Math.sin(
              time *
              0.70 +
              runtime.groupIndex,
            ) +
            audio *
            0.05
          );
      },
    );

    horizontalHelixParticles.forEach((runtime) => {
      const attribute = runtime.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;

      attribute.copyArray(
        buildHorizontalHelixParticles(
          runtime.groupIndex,
          runtime.strandIndex,
          time,
          runtime.seed,
        ),
      );
      attribute.needsUpdate = true;

      runtime.material.opacity =
        (
          runtime.groupIndex === 0
            ? 0.095
            : runtime.groupIndex === 1
              ? 0.075
              : 0.060
        ) *
        (
          1.0 +
          audio * 0.06
        );
    });

    streams.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildStream(
            config,
            time,
            audio,
          ),
        );

        attribute.needsUpdate =
          true;

        material.uniforms
          .uTime.value =
          time;

        material.uniforms
          .uAudio.value =
          THREE.MathUtils.lerp(
            material.uniforms
              .uAudio.value,
            audio,
            0.10,
          );
      },
    );

    particles.forEach(
      (runtime) => {
        const positionAttribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        positionAttribute.copyArray(
          buildParticles(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        positionAttribute
          .needsUpdate =
          true;

        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.46
              : 0.38
          ) *
          (
            0.88 +
            0.12 *
            Math.sin(
              time * 2.0 +
              runtime.groupIndex * 1.7,
            ) +
            audio * 0.22
          );
      },
    );


    hotspotParticles.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildHotspotParticles(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        /*
         * Bloom pulse: brightest points breathe independently
         * from the base line, matching the reference's electric hotspots.
         */
        const pulse =
          0.82 +
          0.18 *
          Math.sin(
            time * 2.4 +
            runtime.groupIndex,
          );

        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.34
              : 0.28
          ) *
          pulse *
          (
            1.0 +
            audio * 0.12
          );
      },
    );


    dnaParticles.forEach(
      (runtime) => {
        const positionAttribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        positionAttribute.copyArray(
          buildDnaParticles(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        positionAttribute
          .needsUpdate =
          true;

        runtime.material.opacity =
          (
            0.48 -
            runtime.groupIndex * 0.05
          ) *
          (
            0.88 +
            0.12 *
            Math.sin(
              time * 2.3 +
              runtime.groupIndex * 1.2,
            ) +
            audio * 0.24
          );
      },
    );


    hotspotHalos.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildHotspotHalo(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        const haloPulse =
          0.82 +
          0.18 *
          Math.sin(
            time * 2.0 +
            runtime.groupIndex,
          );

        runtime.material.opacity =
          (
            0.075 -
            runtime.groupIndex *
            0.010
          ) *
          haloPulse *
          (
            1.0 +
            audio * 0.14
          );
      },
    );


    plasmaFabric.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildPlasmaFabric(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        const pulse =
          0.90 +
          0.10 *
          Math.sin(
            time * 1.25 +
            runtime.groupIndex * 1.1,
          ) +
          audio * 0.10;

        runtime.material.opacity =
          (
            runtime.groupIndex === 0
              ? 0.12
              : runtime.groupIndex === 1
                ? 0.095
                : 0.080
          ) *
          pulse;
      },
    );


    outerRibbons.forEach(
      (runtime) => {
        const attribute =
          runtime.geometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        attribute.copyArray(
          buildOuterRibbon(
            runtime.groupIndex,
            time,
            audio,
            runtime.seed,
          ),
        );

        attribute.needsUpdate =
          true;

        const pulse =
          0.90 +
          0.10 *
          Math.sin(
            time * 0.95 +
            runtime.groupIndex,
          );

        runtime.material.opacity =
          (
            runtime.groupIndex === 1
              ? 0.065
              : 0.052
          ) *
          pulse;
      },
    );

    dnaMeshes.forEach(
      (runtime) => {
        const data =
          buildDnaMesh(
            runtime.groupIndex,
            time,
          );

        const a =
          runtime.strandGeometryA
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        const b =
          runtime.strandGeometryB
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        const l =
          runtime.ladderGeometry
            .getAttribute(
              "position",
            ) as THREE.BufferAttribute;

        a.copyArray(
          data.strandA,
        );

        b.copyArray(
          data.strandB,
        );

        l.copyArray(
          data.ladder,
        );

        a.needsUpdate =
          true;

        b.needsUpdate =
          true;

        l.needsUpdate =
          true;

        const pulse =
          0.86 +
          0.14 *
          Math.sin(
            time * 1.2 +
            runtime.groupIndex,
          );

        runtime.strandMaterial.opacity =
          (
            0.13 -
            runtime.groupIndex *
            0.018
          ) *
          pulse *
          (
            1.0 +
            audio * 0.20
          );

        runtime.ladderMaterial.opacity =
          (
            0.24 -
            runtime.groupIndex *
            0.018
          ) *
          pulse *
          (
            0.90 +
            audio * 0.15
          );
      },
    );
  });



  return (
    <group
      rotation={[
        PLASMA_RING_ROTATION_X,
        0,
        0,
      ]}
    >




      {largeSpiralBody.map(
        ({
          line,
          strandIndex,
          bodyIndex,
        }) => (
          <primitive
            key={
              `large-spiral-body-${strandIndex}-${bodyIndex}`
            }
            object={
              line
            }
          />
        ),
      )}

      {largeSpiralParticles.map(
        ({
          points,
          strandIndex,
        }) => (
          <primitive
            key={
              `large-spiral-particles-${strandIndex}`
            }
            object={
              points
            }
          />
        ),
      )}




      {heroPlasmaRibbons.map(
        ({
          mesh,
          ribbonIndex,
        }) => (
          <primitive
            key={
              `hero-plasma-ribbon-${ribbonIndex}`
            }
            object={
              mesh
            }
          />
        ),
      )}

      <primitive object={gapField.mesh} />
      <primitive object={gapParticles.points} />

      {largeSpiral.map(
        ({
          line,
          strandIndex,
        }) => (
          <primitive
            key={
              `large-spiral-${strandIndex}`
            }
            object={
              line
            }
          />
        ),
      )}

      {horizontalPlasmaBody.map(
        ({
          line,
          groupIndex,
          strandIndex,
          bodyIndex,
        }) => (
          <primitive
            key={
              `horizontal-body-${groupIndex}-${strandIndex}-${bodyIndex}`
            }
            object={
              line
            }
          />
        ),
      )}



      {horizontalHelixGlow.map(
        ({
          points,
          groupIndex,
          strandIndex,
        }) => (
          <primitive
            key={
              `horizontal-helix-glow-${groupIndex}-${strandIndex}`
            }
            object={
              points
            }
          />
        ),
      )}

      {horizontalHelixMesh.map(
        ({
          lines,
          groupIndex,
        }) => (
          <primitive
            key={
              `horizontal-helix-mesh-${groupIndex}`
            }
            object={
              lines
            }
          />
        ),
      )}

      {horizontalHelix.map(({ line, groupIndex, strandIndex }) => (
        <primitive
          key={`horizontal-helix-${groupIndex}-${strandIndex}`}
          object={line}
        />
      ))}


      {horizontalTransitionParticles.map(
        ({
          points,
          groupIndex,
          strandIndex,
        }) => (
          <primitive
            key={
              `horizontal-transition-${groupIndex}-${strandIndex}`
            }
            object={
              points
            }
          />
        ),
      )}

      {horizontalHelixParticles.map(({ points, groupIndex, strandIndex }) => (
        <primitive
          key={`horizontal-helix-particles-${groupIndex}-${strandIndex}`}
          object={points}
        />
      ))}

      {streams.map(
        ({
          line,
        }, index) => (
          <primitive
            key={
              `plasma-stream-${index}`
            }
            object={
              line
            }
          />
        ),
      )}

      {particles.map(
        ({
          points,
        }, index) => (
          <primitive
            key={
              `plasma-particles-${index}`
            }
            object={
              points
            }
          />
        ),
      )}





      {plasmaFabric.map(
        ({
          points,
          groupIndex,
        }) => (
          <primitive
            key={
              `plasma-fabric-${groupIndex}`
            }
            object={
              points
            }
          />
        ),
      )}



      {outerRibbons.map(
        ({
          points,
          groupIndex,
        }) => (
          <primitive
            key={
              `outer-ribbon-${groupIndex}`
            }
            object={
              points
            }
          />
        ),
      )}

      {dnaMeshes.map(
        ({
          strandA,
          strandB,
          ladder,
          groupIndex,
        }) => (
          <group
            key={
              `dna-mesh-${groupIndex}`
            }
          >
            <primitive
              object={
                strandA
              }
            />
            <primitive
              object={
                strandB
              }
            />
            <primitive
              object={
                ladder
              }
            />
          </group>
        ),
      )}

      {hotspotHalos.map(
        ({
          points,
          groupIndex,
        }) => (
          <primitive
            key={
              `plasma-hotspot-halo-${groupIndex}`
            }
            object={
              points
            }
          />
        ),
      )}

      {hotspotParticles.map(
        ({
          points,
          groupIndex,
        }) => (
          <primitive
            key={
              `plasma-hotspot-${groupIndex}`
            }
            object={
              points
            }
          />
        ),
      )}

      {dnaParticles.map(
        ({
          points,
          groupIndex,
        }) => (
          <primitive
            key={
              `dna-particles-${groupIndex}`
            }
            object={
              points
            }
          />
        ),
      )}
    </group>
  );
}

