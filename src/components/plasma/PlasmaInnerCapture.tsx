"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PlasmaInnerCaptureProps {
  audioLevel?: number;
}

const FIELD_WIDTH = 36;
const PATH_POINTS = 420;

const ORBIT_ZONE = 1.72;
const RING_X = 0.56;
const RING_TOP = 0.56;
const RING_BOTTOM = 0.515;
const RING_BOTTOM_SHOULDER = 0.565;

/*
 * Ring 4 is the next orbital shell outside Ring 3.
 *
 * It intentionally uses the same left/right side-wave amplitude
 * and frequency as Ring 3 so both systems remain visually coupled.
 * Its orbital radius is larger, and its phase is offset to create
 * controlled crossings with Ring 3.
 */
const RING4_ORBIT_ZONE = 2.05;
const RING4_X = 0.79;
const RING4_TOP = 0.77;
const RING4_BOTTOM = 0.70;
const RING4_BOTTOM_SHOULDER = 0.745;

const GAP_POINTS = 300;
const GAP_ROWS = 11;
const GAP_PARTICLES = 1350;
const RING4_GAP_POINTS = 300;
const RING4_GAP_ROWS = 11;
const RING4_GAP_PARTICLES = 1350;
const VERTICAL_PLASMA_SHELLS = 5;
const VERTICAL_PLASMA_POINTS = 260;
const VERTICAL_PLASMA_PARTICLES = 950;
const VERTICAL_PLASMA_AUDIO = 0.55;

const WAVE_SPEED = 1.55;
const AUDIO_SMOOTH = 0.085;

const CYAN = new THREE.Color("#73efff");
const ELECTRIC = new THREE.Color("#2a8cff");
const VIOLET = new THREE.Color("#735cff");

type Branch = 1 | -1;

interface StrandConfig {
  branch: Branch;
  phase: number;
  color: THREE.Color;
  opacity: number;
  zOffset: number;
  secondary: boolean;
}

const STRANDS: StrandConfig[] = [
  {
    branch: 1,
    phase: 0,
    color: CYAN,
    opacity: 0.40,
    zOffset: 0.018,
    secondary: false,
  },
  {
    branch: -1,
    phase: 0.72,
    color: ELECTRIC,
    opacity: 0.28,
    zOffset: -0.018,
    secondary: false,
  },
  {
    branch: 1,
    phase: 1.44,
    color: ELECTRIC,
    opacity: 0.15,
    zOffset: 0.055,
    secondary: true,
  },
  {
    branch: -1,
    phase: 2.16,
    color: VIOLET,
    opacity: 0.09,
    zOffset: -0.055,
    secondary: true,
  },
];

/*
 * RING 4 — four lines in two mirrored groups.
 *
 * Group A:
 *   upper primary
 *   upper secondary
 *
 * Group B:
 *   lower primary
 *   lower secondary
 *
 * The phase offsets are deliberately paired so the large wave can
 * cross Ring 3 without creating a random knot.
 */
const RING4_STRANDS: StrandConfig[] = [
  // GROUP A — upper pair
  {
    branch: 1,
    phase: Math.PI * 0.36,
    color: CYAN,
    opacity: 0.155,
    zOffset: 0.085,
    secondary: false,
  },
  {
    branch: 1,
    phase: Math.PI * 1.52,
    color: ELECTRIC,
    opacity: 0.075,
    zOffset: 0.125,
    secondary: true,
  },

  // GROUP B — lower pair
  {
    branch: -1,
    phase: Math.PI * 1.08,
    color: ELECTRIC,
    opacity: 0.150,
    zOffset: -0.085,
    secondary: false,
  },
  {
    branch: -1,
    phase: Math.PI * 2.20,
    color: VIOLET,
    opacity: 0.068,
    zOffset: -0.125,
    secondary: true,
  },
];


interface PathPoint {
  x: number;
  y: number;
  z: number;
  orbit: number;
}

function smooth01(v: number) {
  return v * v * (3 - 2 * v);
}

function samplePath(
  x: number,
  branch: Branch,
  phase: number,
  secondary: boolean,
  time: number,
  audio: number,
): PathPoint {
  const distance = Math.abs(x);

  const centerWeight =
    1 -
    THREE.MathUtils.clamp(
      distance / ORBIT_ZONE,
      0,
      1,
    );

  const orbit = smooth01(centerWeight);
  const audioGain = 1 + audio * 0.9;

  const wave1 = Math.sin(
    x * 3.15 -
      time * WAVE_SPEED +
      phase,
  );

  const wave2 = Math.sin(
    x * 7.9 +
      time * 2.15 +
      phase * 1.7,
  );

  const wave3 = Math.sin(
    x * 13.8 -
      time * 3.25 +
      phase * 2.3,
  );

  /*
   * EXACTLY THE SAME BASE AMPLITUDE AS RING 3.
   * This is what creates the crossing geometry instead of one
   * system visually overpowering the other.
   */
  const sideAmplitude =
    (
      SIDE_BASE_AMPLITUDE +
      Math.min(
        distance,
        4.5,
      ) *
        0.030
    ) *
    audioGain;

  let sideY =
    wave1 * sideAmplitude +
    wave2 * SIDE_SECONDARY_AMPLITUDE +
    wave3 * SIDE_DETAIL_AMPLITUDE;

  sideY +=
    branch *
    (secondary ? 0.014 : 0.008);

  const normalized =
    THREE.MathUtils.clamp(
      (x + ORBIT_ZONE) /
        (ORBIT_ZONE * 2),
      0,
      1,
    );

  const theta =
    Math.PI * (1 - normalized);

  const orbitRadiusY =
    branch === 1
      ? RING_TOP
      : RING_BOTTOM;

  const lowerWeight =
    branch === -1
      ? Math.pow(
          Math.sin(theta),
          1.35,
        )
      : 0;

  const lowerRadius =
    branch === -1
      ? orbitRadiusY +
        lowerWeight *
          (RING_BOTTOM_SHOULDER -
            orbitRadiusY)
      : orbitRadiusY;

  const orbitX =
    Math.cos(theta) * RING_X;

  const orbitY =
    branch *
    Math.sin(theta) *
    lowerRadius;

  const ripple =
    Math.sin(
      theta * 8 -
        time * (2 + audio * 1.8) +
        phase,
    ) *
    (
      branch === -1
        ? 0.03 + audio * 0.032
        : 0.026 + audio * 0.03
    );

  const orbitZ =
    Math.sin(theta) *
    branch *
    (
      0.122 +
      (secondary ? 0.036 : 0)
    );

  const finalOrbitY =
    orbitY + ripple * branch;

  const finalOrbitZ =
    orbitZ +
    Math.cos(
      theta * 4 -
        time * 1.4 +
        phase,
    ) *
      (0.01 + audio * 0.012);

  const shoulder =
    Math.exp(
      -Math.pow(
        (Math.abs(x) - 1.22) / 0.36,
        2,
      ),
    );

  sideY +=
    wave1 *
    shoulder *
    0.05 *
    audioGain *
    branch;

  let y =
    sideY * (1 - orbit) +
    finalOrbitY * orbit;

  let z =
    (
      secondary ? 0.055 : 0.018
    ) *
      (branch === 1 ? 1 : -1) +
    finalOrbitZ * orbit;

  const pressure =
    Math.exp(
      -Math.pow(x / 1.05, 2),
    );

  y +=
    Math.sin(
      time * 4 + phase,
    ) *
    pressure *
    (
      branch === -1
        ? 0.006 + audio * 0.018
        : 0.01 + audio * 0.028
    );

  if (secondary) {
    z +=
      Math.sin(
        x * 2.4 -
          time * 1.1 +
          phase,
      ) * 0.018;
  }

  return {
    x:
      x * (1 - orbit) +
      orbitX * orbit,
    y,
    z,
    orbit,
  };
}


/*
 * SIDE INTERWEAVE
 *
 * The uploaded sketch shows the intended relationship clearly:
 *
 *   Ring 4  ~~~~~\____/~~~~\____/~~~~
 *   Ring 3  ~~~~_/    \____/    \~~~~
 *
 * The two systems should repeatedly cross in the open left/right
 * regions before entering their respective orbital rings.
 *
 * We therefore give both systems the same base amplitude and
 * wavelength, but use a controlled phase offset plus a tiny
 * frequency offset so the crossings drift naturally instead of
 * forming one rigid repeating lattice.
 */
const SIDE_BASE_AMPLITUDE = 0.115;
const SIDE_SECONDARY_AMPLITUDE = 0.024;
const SIDE_DETAIL_AMPLITUDE = 0.007;

const RING4_SIDE_PHASE_SHIFT = Math.PI * 0.50;
const RING4_SIDE_FREQ_SHIFT = 0.045;

const SIDE_CROSS_ZONE = 2.70;


function makeSoftGlowLine(
  config: StrandConfig,
  opacityScale: number,
  zLift: number,
) {
  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array(
        PATH_POINTS * 3,
      ),
      3,
    ),
  );

  const material =
    new THREE.LineBasicMaterial({
      color: config.color,
      transparent: true,
      opacity:
        config.opacity *
        opacityScale,
      blending:
        THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });

  const line = new THREE.Line(
    geometry,
    material,
  );

  line.position.z = zLift;
  line.frustumCulled = false;

  return {
    geometry,
    material,
    line,
  };
}

function sampleRing4Path(
  x: number,
  branch: Branch,
  phase: number,
  secondary: boolean,
  time: number,
  audio: number,
): PathPoint {
  const distance = Math.abs(x);

  const centerWeight =
    1 -
    THREE.MathUtils.clamp(
      distance / RING4_ORBIT_ZONE,
      0,
      1,
    );

  const orbit =
    smooth01(centerWeight);

  /*
   * Keep Ring 4 side-wave amplitude identical to Ring 3.
   * Only its phase and orbital footprint differ.
   */
  const audioGain =
    1 + audio * 0.90;

  const wave1 = Math.sin(
    x * 3.15 -
      time * WAVE_SPEED +
      phase,
  );

  const wave2 = Math.sin(
    x * 7.9 +
      time * 2.15 +
      phase * 1.7,
  );

  const wave3 = Math.sin(
    x * 13.8 -
      time * 3.25 +
      phase * 2.3,
  );

  const sideAmplitude =
    (
      SIDE_BASE_AMPLITUDE +
      Math.min(
        distance,
        4.5,
      ) *
        0.030
    ) * audioGain;

  let sideY =
    wave1 * sideAmplitude +
    wave2 * SIDE_SECONDARY_AMPLITUDE +
    wave3 * SIDE_DETAIL_AMPLITUDE;

  sideY +=
    branch *
    (secondary ? 0.016 : 0.010);

  /*
   * Ring 4 orbital section.
   */
  const normalized =
    THREE.MathUtils.clamp(
      (x + RING4_ORBIT_ZONE) /
        (RING4_ORBIT_ZONE * 2),
      0,
      1,
    );

  const theta =
    Math.PI * (1 - normalized);

  const orbitRadiusY =
    branch === 1
      ? RING4_TOP
      : RING4_BOTTOM;

  const lowerWeight =
    branch === -1
      ? Math.pow(
          Math.sin(theta),
          1.30,
        )
      : 0;

  const lowerRadius =
    branch === -1
      ? orbitRadiusY +
        lowerWeight *
          (
            RING4_BOTTOM_SHOULDER -
            orbitRadiusY
          )
      : orbitRadiusY;

  const orbitX =
    Math.cos(theta) *
    RING4_X;

  const orbitY =
    branch *
    Math.sin(theta) *
    lowerRadius;

  const crossingRipple =
    Math.sin(
      theta * 7.4 -
        time *
          (
            1.8 +
            audio * 1.6
          ) +
        phase,
    ) *
    (
      branch === -1
        ? 0.022 + audio * 0.028
        : 0.020 + audio * 0.026
    );

  const orbitZ =
    Math.sin(theta) *
    branch *
    (
      0.19 +
      (secondary ? 0.045 : 0)
    );

  /*
   * Cross-beam term:
   * this is deliberately phase-shifted against Ring 3 so the
   * two systems intersect repeatedly on the left/right approach
   * instead of sitting in parallel lanes.
   */
  const crossWave =
    Math.sin(
      x * 2.35 -
        time * 1.25 +
        phase * 0.72,
    ) *
    (
      0.022 +
      audio * 0.026
    );

  const sideInterweaveMask =
    1 -
    smooth01(
      THREE.MathUtils.clamp(
        distance /
          SIDE_CROSS_ZONE,
        0,
        1,
      ),
    );

  sideY +=
    crossWave *
    (
      0.55 +
      0.45 *
        Math.cos(
          x * 1.4 +
            time * 0.75,
        )
    ) *
    (
      0.35 +
      0.65 *
        sideInterweaveMask
    );

  const finalOrbitY =
    orbitY +
    crossingRipple * branch;

  const finalOrbitZ =
    orbitZ +
    Math.cos(
      theta * 3.5 -
        time * 1.2 +
        phase,
    ) *
      (
        0.014 +
        audio * 0.015
      );

  /*
   * Wider shoulders let Ring 4 visibly cross through the Ring-3
   * field instead of disappearing behind the center.
   */
  const shoulder =
    Math.exp(
      -Math.pow(
        (
          Math.abs(x) -
          1.72
        ) /
          0.44,
        2,
      ),
    );

  sideY +=
    wave1 *
    shoulder *
    0.032 *
    audioGain *
    branch;

  let y =
    sideY *
      (1 - orbit) +
    finalOrbitY *
      orbit;

  let z =
    (
      secondary
        ? 0.10
        : 0.075
    ) *
      (branch === 1 ? 1 : -1) +
    finalOrbitZ *
      orbit;

  /*
   * Small central breathing term makes Ring 4 participate in the
   * same energy system without creating a second independent pulse.
   */
  const pressure =
    Math.exp(
      -Math.pow(
        x / 1.35,
        2,
      ),
    );

  y +=
    Math.sin(
      time * 3.7 +
        phase,
    ) *
    pressure *
    (
      branch === -1
        ? 0.004 + audio * 0.012
        : 0.006 + audio * 0.018
    );

  if (secondary) {
    z +=
      Math.sin(
        x * 2.1 -
          time * 1.0 +
          phase,
      ) *
      0.020;
  }

  return {
    x:
      x *
        (1 - orbit) +
      orbitX * orbit,
    y,
    z,
    orbit,
  };
}

function makeLine(
  config: StrandConfig,
) {
  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array(
        PATH_POINTS * 3,
      ),
      3,
    ),
  );

  const material =
    new THREE.LineBasicMaterial({
      color: config.color,
      transparent: true,
      opacity: config.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });

  const line = new THREE.Line(
    geometry,
    material,
  );

  line.frustumCulled = false;

  return {
    geometry,
    material,
    line,
  };
}

/*
 * GAP VOLUME
 *
 * Unlike the previous implementation this uses multiple rows
 * across the gap. The fragment shader receives a real vertical UV
 * gradient, so the visible energy occupies the entire interior,
 * rather than behaving like an almost invisible flat sheet.
 */
const GAP_VERTEX = `
  varying vec2 vUv;
  varying float vFlow;

  uniform float uTime;
  uniform float uAudio;

  void main() {
    vUv = uv;

    float flowA =
      sin(
        uv.x * 22.0 -
        uTime * 2.2
      );

    float flowB =
      sin(
        uv.x * 51.0 +
        uTime * 3.7 +
        uv.y * 5.0
      );

    vFlow =
      0.80 +
      flowA * 0.08 +
      flowB * 0.04 +
      uAudio * 0.10;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        position,
        1.0
      );
  }
`;

const GAP_FRAGMENT = `
  varying vec2 vUv;
  varying float vFlow;

  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uAudio;
  uniform float uTime;

  void main() {
    float sideDistance =
      abs(vUv.x - 0.5) * 2.0;

    /*
     * Keep the horizontal wave body present across the field,
     * but concentrate energy toward left/right where the wave
     * visually travels. The central ring zone stays controlled.
     */
    float sideEnvelope =
      0.28 +
      smoothstep(
        0.10,
        0.46,
        sideDistance
      ) * 0.84;

    float centerSuppression =
      1.0 -
      0.58 *
      exp(
        -pow(
          (vUv.x - 0.5) * 4.2,
          2.0
        )
      );

    float edgeFade =
      smoothstep(
        0.004,
        0.055,
        vUv.y
      ) *
      smoothstep(
        0.996,
        0.945,
        vUv.y
      );

    float transverse =
      0.80 +
      0.20 *
      (
        1.0 -
        abs(
          vUv.y * 2.0 -
          1.0
        )
      );

    float waveCloudA =
      sin(
        vUv.x * 11.0 -
        uTime * 1.15 +
        vUv.y * 4.0
      );

    float waveCloudB =
      sin(
        vUv.x * 23.0 +
        uTime * 1.75 -
        vUv.y * 7.0
      );

    float waveCloudC =
      sin(
        vUv.x * 41.0 -
        uTime * 2.65 +
        vUv.y * 13.0
      );

    float cloud =
      0.70 +
      0.16 * waveCloudA +
      0.09 * waveCloudB +
      0.05 * waveCloudC;

    float movingHotspot =
      0.74 +
      0.26 *
      sin(
        vUv.x * 58.0 -
        uTime * 3.1 +
        vUv.y * 15.0
      );

    float turbulence =
      0.88 +
      0.12 *
      sin(
        vUv.x * 76.0 -
        uTime * 4.4 +
        vUv.y * 24.0
      );

    float energy =
      sideEnvelope *
      centerSuppression *
      edgeFade *
      transverse *
      cloud *
      movingHotspot *
      turbulence *
      vFlow *
      (
        1.0 +
        uAudio * 0.30
      );

    float alpha =
      energy *
      (
        uOpacity * 1.02 +
        uAudio * 0.24
      );

    if (alpha < 0.0008) discard;

    gl_FragColor =
      vec4(
        uColor,
        alpha
      );
  }
`;






function makeGapVolume(
  color: THREE.Color,
  opacity: number,
  phase: number,
) {
  const vertexCount =
    GAP_POINTS * GAP_ROWS;

  const positions =
    new Float32Array(
      vertexCount * 3,
    );

  const uvs =
    new Float32Array(
      vertexCount * 2,
    );

  const indices: number[] = [];

  for (
    let i = 0;
    i < GAP_POINTS - 1;
    i++
  ) {
    for (
      let row = 0;
      row < GAP_ROWS - 1;
      row++
    ) {
      const a =
        i * GAP_ROWS + row;

      const b = a + 1;

      const c =
        (i + 1) * GAP_ROWS +
        row;

      const d = c + 1;

      indices.push(
        a,
        b,
        c,
        b,
        d,
        c,
      );
    }
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3,
    ),
  );

  geometry.setAttribute(
    "uv",
    new THREE.BufferAttribute(
      uvs,
      2,
    ),
  );

  geometry.setIndex(indices);

  const material =
    new THREE.ShaderMaterial({
      vertexShader: GAP_VERTEX,
      fragmentShader: GAP_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
        uColor: { value: color },
        uOpacity: { value: opacity },
      },
    });

  return {
    geometry,
    material,
    phase,
  };
}

function makeRing4GapVolume(
  color: THREE.Color,
  opacity: number,
  phase: number,
) {
  const vertexCount =
    RING4_GAP_POINTS *
    RING4_GAP_ROWS;

  const positions =
    new Float32Array(
      vertexCount * 3,
    );

  const uvs =
    new Float32Array(
      vertexCount * 2,
    );

  const indices: number[] = [];

  for (
    let i = 0;
    i < RING4_GAP_POINTS - 1;
    i++
  ) {
    for (
      let row = 0;
      row < RING4_GAP_ROWS - 1;
      row++
    ) {
      const a =
        i * RING4_GAP_ROWS + row;

      const b = a + 1;

      const c =
        (i + 1) *
          RING4_GAP_ROWS +
        row;

      const d = c + 1;

      indices.push(
        a,
        b,
        c,
        b,
        d,
        c,
      );
    }
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3,
    ),
  );

  geometry.setAttribute(
    "uv",
    new THREE.BufferAttribute(
      uvs,
      2,
    ),
  );

  geometry.setIndex(indices);

  const material =
    new THREE.ShaderMaterial({
      vertexShader:
        GAP_VERTEX,
      fragmentShader:
        GAP_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending:
        THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
        uColor: {
          value: color,
        },
        uOpacity: {
          value: opacity,
        },
      },
    });

  return {
    geometry,
    material,
    phase,
  };
}

function makeRing4GapParticles() {
  const count =
    RING4_GAP_PARTICLES;

  const positions =
    new Float32Array(
      count * 3,
    );

  const phase =
    new Float32Array(count);

  const width =
    new Float32Array(count);

  for (
    let i = 0;
    i < count;
    i++
  ) {
    phase[i] =
      Math.random();

    width[i] =
      Math.random();
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3,
    ),
  );

  const material =
    new THREE.PointsMaterial({
      color: ELECTRIC,
      size: 0.0095,
      transparent: true,
      opacity: 0.20,
      blending:
        THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
    });

  return {
    geometry,
    material,
    positions,
    phase,
    width,
    count,
  };
}



const VERTICAL_SHELL_VERTEX = `
  varying float vPlasma;

  attribute float shellSeed;

  uniform float uTime;
  uniform float uAudio;
  uniform float uPhase;

  void main() {
    float waveA =
      sin(
        position.y * 10.0 -
        uTime * 1.6 +
        uPhase
      );

    float waveB =
      sin(
        position.x * 13.0 +
        uTime * 2.2 +
        uPhase * 1.7
      );

    vPlasma =
      0.72 +
      waveA * 0.15 +
      waveB * 0.10 +
      uAudio * 0.18;

    vec3 p =
      position;

    float breathing =
      1.0 +
      (
        0.010 +
        uAudio * 0.020
      ) *
      sin(
        atan(
          p.y,
          p.x
        ) * 4.0 -
        uTime * 1.15 +
        uPhase
      );

    p.xy *= breathing;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        p,
        1.0
      );
  }
`;

const VERTICAL_SHELL_FRAGMENT = `
  varying float vPlasma;

  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;

  void main() {
    float shimmer =
      0.72 +
      0.28 *
      sin(
        gl_FragCoord.x * 0.035 +
        gl_FragCoord.y * 0.018 -
        uTime * 3.4
      );

    float alpha =
      uOpacity *
      vPlasma *
      shimmer;

    if (alpha < 0.004)
      discard;

    gl_FragColor =
      vec4(
        uColor,
        alpha
      );
  }
`;

function makeVerticalPlasmaShell(
  ring: 3 | 4,
  shellIndex: number,
  color: THREE.Color,
) {
  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array(
        VERTICAL_PLASMA_POINTS * 3,
      ),
      3,
    ),
  );

  const material =
    new THREE.ShaderMaterial({
      vertexShader:
        VERTICAL_SHELL_VERTEX,
      fragmentShader:
        VERTICAL_SHELL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending:
        THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: {
          value: 0,
        },
        uAudio: {
          value: 0,
        },
        uPhase: {
          value:
            shellIndex *
            0.72,
        },
        uColor: {
          value: color,
        },
        uOpacity: {
          value:
            ring === 3
              ? 0.12
              : 0.095,
        },
      },
    });

  return {
    geometry,
    material,
    ring,
    shellIndex,
    color,
  };
}

function makeVerticalPlasmaParticles() {
  const count =
    VERTICAL_PLASMA_PARTICLES;

  const positions =
    new Float32Array(
      count * 3,
    );

  const phase =
    new Float32Array(count);

  const ring =
    new Float32Array(count);

  const shell =
    new Float32Array(count);

  const seed =
    new Float32Array(count);

  for (
    let i = 0;
    i < count;
    i++
  ) {
    phase[i] =
      Math.random() *
      Math.PI *
      2;

    ring[i] =
      Math.random() < 0.52
        ? 3
        : 4;

    shell[i] =
      Math.random();

    seed[i] =
      Math.random();
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3,
    ),
  );

  const material =
    new THREE.PointsMaterial({
      color: CYAN,
      size: 0.0085,
      transparent: true,
      opacity: 0.20,
      blending:
        THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
      toneMapped: false,
    });

  return {
    geometry,
    material,
    positions,
    phase,
    ring,
    shell,
    seed,
    count,
  };
}

function makeParticles() {
  const positions =
    new Float32Array(
      GAP_PARTICLES * 3,
    );

  const phase =
    new Float32Array(
      GAP_PARTICLES,
    );

  const width =
    new Float32Array(
      GAP_PARTICLES,
    );

  for (
    let i = 0;
    i < GAP_PARTICLES;
    i++
  ) {
    phase[i] = Math.random();
    width[i] = Math.random();
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3,
    ),
  );

  const material =
    new THREE.PointsMaterial({
      color: CYAN,
      size: 0.009,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
    });

  return {
    geometry,
    material,
    positions,
    phase,
    width,
  };
}

export default function PlasmaInnerCapture({
  audioLevel = 0,
}: PlasmaInnerCaptureProps) {
  const lines = useMemo(
    () =>
      STRANDS.map(
        (config) => ({
          config,
          ...makeLine(config),
        }),
      ),
    [],
  );

  const ring4Lines = useMemo(
    () =>
      RING4_STRANDS.map(
        (config) => ({
          config,
          ...makeLine(config),
        }),
      ),
    [],
  );

  /*
   * RING 3 PLASMA GLOW
   *
   * Same exact path as the Ring-3 line groups.
   * These are glow passes, not new wave geometry.
   */
  const ring3GlowLines = useMemo(
    () =>
      STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.50,
            config.branch > 0
              ? -0.006
              : 0.006,
          ),
        }),
      ),
    [],
  );

  const ring3AtmosphereLines = useMemo(
    () =>
      STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.28,
            config.branch > 0
              ? -0.010
              : 0.010,
          ),
        }),
      ),
    [],
  );

  const ring3HaloWideLines = useMemo(
    () =>
      STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.16,
            config.branch > 0
              ? -0.014
              : 0.014,
          ),
        }),
      ),
    [],
  );

  const ring3HaloOuterLines = useMemo(
    () =>
      STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.085,
            config.branch > 0
              ? -0.020
              : 0.020,
          ),
        }),
      ),
    [],
  );

  const ring4GlowLines = useMemo(
    () =>
      RING4_STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.42,
            config.branch > 0
              ? -0.006
              : 0.006,
          ),
        }),
      ),
    [],
  );

  const ring4AtmosphereLines = useMemo(
    () =>
      RING4_STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.24,
            config.branch > 0
              ? -0.010
              : 0.010,
          ),
        }),
      ),
    [],
  );

  /*
   * Two additional halo tiers. These do not change the geometry
   * shape. They build a broader additive light envelope around the
   * Ring-4 wave while keeping the core stroke readable.
   */
  const ring4HaloWideLines = useMemo(
    () =>
      RING4_STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.18,
            config.branch > 0
              ? -0.014
              : 0.014,
          ),
        }),
      ),
    [],
  );

  const ring4HaloOuterLines = useMemo(
    () =>
      RING4_STRANDS.map(
        (config) => ({
          config,
          ...makeSoftGlowLine(
            config,
            0.10,
            config.branch > 0
              ? -0.020
              : 0.020,
          ),
        }),
      ),
    [],
  );

  /*
   * VERTICAL PLASMA SHELLS
   *
   * These are the missing reference layer:
   * multiple luminous, vertically structured plasma contours
   * that wrap around Ring 3 and Ring 4.
   *
   * They are not replacements for the horizontal wave. They
   * complement it, producing the stacked plasma composition
   * visible in the reference.
   */
  const verticalRing3Shells =
    useMemo(
      () =>
        Array.from(
          {
            length:
              VERTICAL_PLASMA_SHELLS,
          },
          (_, shellIndex) =>
            makeVerticalPlasmaShell(
              3,
              shellIndex,
              shellIndex % 2 === 0
                ? CYAN
                : shellIndex === 1
                ? ELECTRIC
                : VIOLET,
            ),
        ),
      [],
    );

  const verticalRing4Shells =
    useMemo(
      () =>
        Array.from(
          {
            length:
              VERTICAL_PLASMA_SHELLS,
          },
          (_, shellIndex) =>
            makeVerticalPlasmaShell(
              4,
              shellIndex,
              shellIndex % 2 === 0
                ? VIOLET
                : shellIndex === 1
                ? ELECTRIC
                : CYAN,
            ),
        ),
      [],
    );

  const verticalPlasmaParticles =
    useMemo(
      () =>
        makeVerticalPlasmaParticles(),
      [],
    );

  const verticalRing3ShellObjects =
    useMemo(
      () =>
        verticalRing3Shells.map(
          ({
            geometry,
            material,
          }) =>
            new THREE.Line(
              geometry,
              material,
            ),
        ),
      [verticalRing3Shells],
    );

  const verticalRing4ShellObjects =
    useMemo(
      () =>
        verticalRing4Shells.map(
          ({
            geometry,
            material,
          }) =>
            new THREE.Line(
              geometry,
              material,
            ),
        ),
      [verticalRing4Shells],
    );

  const gapVolumes = useMemo(
    () => [
      makeGapVolume(
        CYAN,
        0.62,
        0.0,
      ),
      makeGapVolume(
        ELECTRIC,
        0.34,
        0.65,
      ),
      makeGapVolume(
        VIOLET,
        0.09,
        1.20,
      ),
      makeGapVolume(
        CYAN,
        0.055,
        1.72,
      ),
      makeGapVolume(
        ELECTRIC,
        0.028,
        2.18,
      ),
    ],
    [],
  );

  const ring4PlasmaParticles = useMemo(() => {
    const count = 320;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const spread = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      spread[i] = Math.random();
    }

    const geometry =
      new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        positions,
        3,
      ),
    );

    const material =
      new THREE.PointsMaterial({
        color: ELECTRIC,
        size: 0.009,
        transparent: true,
        opacity: 0.18,
        blending:
          THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        sizeAttenuation: true,
      });

    return {
      geometry,
      material,
      positions,
      seeds,
      spread,
      count,
    };
  }, []);


  /*
   * RING 4 PLASMA BODY
   *
   * Same mechanism as the original InnerCapture:
   * the plasma is a volume between the actual upper/lower
   * Ring-4 paths, not a second free-floating wave.
   */
  const ring4GapVolumes = useMemo(
    () => [
      makeRing4GapVolume(
        ELECTRIC,
        0.30,
        0.10,
      ),
      makeRing4GapVolume(
        VIOLET,
        0.24,
        0.64,
      ),
      makeRing4GapVolume(
        CYAN,
        0.075,
        1.18,
      ),
    ],
    [],
  );

  const ring4GapParticles =
    useMemo(
      () =>
        makeRing4GapParticles(),
      [],
    );

  const particles =
    useMemo(
      () => makeParticles(),
      [],
    );

  useFrame((state) => {
    const time =
      state.clock.getElapsedTime();

    const targetAudio =
      THREE.MathUtils.clamp(
        audioLevel,
        0,
        1,
      );

    const previous =
      Number(
        lines[0].material
          .userData.audio ?? 0,
      );

    const audio =
      THREE.MathUtils.lerp(
        previous,
        targetAudio,
        AUDIO_SMOOTH,
      );


    /*
     * ----------------------------------------------------------
     * VERTICAL ORBITAL PLASMA — RING 3 + RING 4
     * ----------------------------------------------------------
     *
     * The shell curves orbit the existing ring radii and are
     * vertically stacked. Their motion is phase-locked to the
     * same time/audio signal as the horizontal wave.
     */
    const updateVerticalShell =
      (
        shellSet: ReturnType<
          typeof makeVerticalPlasmaShell
        >[],
        ring: 3 | 4,
      ) => {
        shellSet.forEach(
          ({
            geometry,
            material,
            shellIndex,
          }) => {
            const position =
              geometry.getAttribute(
                "position",
              ) as THREE.BufferAttribute;

            const shellU =
              shellIndex /
              (
                VERTICAL_PLASMA_SHELLS -
                1
              );

            const shellCenter =
              shellU - 0.5;

            const radiusX =
              ring === 3
                ? RING_X *
                  (
                    0.96 +
                    shellCenter *
                      0.18
                  )
                : RING4_X *
                  (
                    0.97 +
                    shellCenter *
                      0.14
                  );

            const radiusY =
              ring === 3
                ? RING_TOP *
                  (
                    0.94 +
                    shellCenter *
                      0.20
                  )
                : RING4_TOP *
                  (
                    0.95 +
                    shellCenter *
                      0.16
                  );

            const depth =
              ring === 3
                ? 0.120 +
                  Math.abs(
                    shellCenter,
                  ) *
                    0.035
                : 0.175 +
                  Math.abs(
                    shellCenter,
                  ) *
                    0.045;

            for (
              let i = 0;
              i <
                VERTICAL_PLASMA_POINTS;
              i++
            ) {
              const u =
                i /
                (
                  VERTICAL_PLASMA_POINTS -
                  1
                );

              const theta =
                u *
                Math.PI *
                2;

              /*
               * Vertical wave deformation:
               * several harmonics make the shell feel like
               * plasma wrapped around the ring, not a perfect
               * circle.
               */
              const carrier =
                Math.sin(
                  theta * 3.0 -
                    time *
                      (
                        0.95 +
                        audio * 1.2
                      ) +
                    shellIndex *
                      0.62,
                );

              const secondary =
                Math.sin(
                  theta * 7.0 +
                    time * 1.35 +
                    shellIndex *
                      1.07,
                );

              const plasmaBulge =
                (
                  0.016 +
                  audio *
                    (
                      VERTICAL_PLASMA_AUDIO *
                      0.80
                    )
                ) *
                (
                  0.62 *
                    carrier +
                  0.38 *
                    secondary
                );

              /*
               * Slightly stronger vertical displacement at
               * top/bottom, matching the tall reference envelope.
               */
              const verticalBias =
                Math.sin(
                  theta,
                ) *
                (
                  0.018 +
                  audio * 0.022
                );

              const x =
                Math.cos(
                  theta,
                ) *
                (
                  radiusX +
                  plasmaBulge
                );

              const y =
                Math.sin(
                  theta,
                ) *
                (
                  radiusY +
                  plasmaBulge *
                    0.82
                ) +
                verticalBias;

              const z =
                Math.cos(
                  theta *
                    2.0 -
                    time *
                      0.42 +
                    shellIndex,
                ) *
                  depth +
                (
                  ring === 4
                    ? 0.020
                    : 0.000
                );

              position.setXYZ(
                i,
                x,
                y,
                z,
              );
            }

            position.needsUpdate =
              true;

            material.uniforms
              .uTime.value =
              time;

            material.uniforms
              .uAudio.value =
              audio;

            material.opacity =
              0.88 +
              audio * 0.22;
          },
        );
      };

    updateVerticalShell(
      verticalRing3Shells,
      3,
    );

    updateVerticalShell(
      verticalRing4Shells,
      4,
    );

    {
      const {
        geometry,
        material,
        positions,
        phase,
        ring,
        shell,
        seed,
        count,
      } = verticalPlasmaParticles;

      for (
        let i = 0;
        i < count;
        i++
      ) {
        const activeRing =
          ring[i] < 3.5
            ? 3
            : 4;

        const baseRadiusX =
          activeRing === 3
            ? RING_X
            : RING4_X;

        const baseRadiusY =
          activeRing === 3
            ? RING_TOP
            : RING4_TOP;

        const shellOffset =
          (
            shell[i] -
            0.5
          ) *
          (
            activeRing === 3
              ? 0.22
              : 0.28
          );

        const theta =
          (
            phase[i] +
            time *
              (
                0.11 +
                audio * 0.34
              ) *
              (
                0.70 +
                seed[i] * 0.60
              )
          ) %
          (
            Math.PI * 2
          );

        const ripple =
          Math.sin(
            theta * 5.0 -
              time * 1.6 +
              seed[i] * 12.0,
          ) *
          (
            0.012 +
            audio * 0.018
          );

        positions[i * 3] =
          Math.cos(
            theta,
          ) *
          (
            baseRadiusX *
              (
                1.0 +
                shellOffset
              ) +
            ripple
          );

        positions[
          i * 3 + 1
        ] =
          Math.sin(
            theta,
          ) *
          (
            baseRadiusY *
              (
                1.0 +
                shellOffset *
                  0.72
              ) +
            ripple
          );

        positions[
          i * 3 + 2
        ] =
          Math.cos(
            theta * 2.0 +
              seed[i] * 8.0,
          ) *
          (
            activeRing === 3
              ? 0.125
              : 0.185
          ) +
          (
            activeRing === 4
              ? 0.018
              : 0
          );
      }

      geometry
        .getAttribute(
          "position",
        )
        .needsUpdate =
        true;

      material.opacity =
        0.19 +
        audio * 0.24;

      material.size =
        0.0085 +
        audio * 0.0045;
    }

    lines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            samplePath(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y,
            p.z +
              config.zOffset,
          );
        }

        attribute.needsUpdate = true;

        /*
         * Keep line brightness controlled.
         */
        material.opacity =
          config.opacity *
          (
            0.86 +
            audio * 0.06
          );

        material.userData.audio =
          audio;
      },
    );


    /*
     * ----------------------------------------------------------
     * RING 4 — 4 ORBITAL LINES
     * ----------------------------------------------------------
     *
     * Same left/right amplitude as Ring 3.
     * Phase offsets create controlled crossings.
     */
    ring4Lines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            sampleRing4Path(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y,
            p.z +
              config.zOffset,
          );
        }

        attribute.needsUpdate = true;

        material.opacity =
          config.opacity *
          (
            0.90 +
            audio * 0.08
          );

        material.userData.audio =
          audio;
      },
    );



    /*
     * RING 3 PLASMA GLOW PASSES
     *
     * Every pass samples the exact Ring-3 path. There is no
     * independent side field, no free-floating volume, and no
     * altered orbital calculation.
     */
    ring3GlowLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            samplePath(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y +
              Math.sin(
                x * 2.2 -
                  time * 1.55 +
                  config.phase,
              ) *
                (
                  0.002 +
                  audio * 0.006
                ),
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.004
                  : 0.004
              ),
          );
        }

        attribute.needsUpdate =
          true;

        material.opacity =
          config.opacity *
          (
            0.96 +
            audio * 0.24
          );
      },
    );

    ring3AtmosphereLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            samplePath(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y +
              Math.sin(
                x * 1.35 -
                  time * 1.10 +
                  config.phase,
              ) *
                (
                  0.006 +
                  audio * 0.010
                ),
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.008
                  : 0.008
              ),
          );
        }

        attribute.needsUpdate =
          true;

        material.opacity =
          config.opacity *
          (
            0.84 +
            audio * 0.22
          );
      },
    );

    ring3HaloWideLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            samplePath(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y +
              Math.sin(
                x * 0.95 +
                  time * 0.75 +
                  config.phase,
              ) *
                (
                  0.010 +
                  audio * 0.014
                ),
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.012
                  : 0.012
              ),
          );
        }

        attribute.needsUpdate =
          true;

        material.opacity =
          config.opacity *
          (
            0.74 +
            audio * 0.20
          );
      },
    );

    ring3HaloOuterLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            samplePath(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y +
              Math.sin(
                x * 0.60 -
                  time * 0.55 +
                  config.phase,
              ) *
                (
                  0.014 +
                  audio * 0.018
                ),
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.018
                  : 0.018
              ),
          );
        }

        attribute.needsUpdate =
          true;

        material.opacity =
          config.opacity *
          (
            0.62 +
            audio * 0.18
          );
      },
    );

    /*
     * RING 4 SOFT HALO
     *
     * Same path, slightly softer opacity. This makes the wave
     * appear luminous rather than simply thicker.
     */
    ring4GlowLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            sampleRing4Path(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          /*
           * Microscopic vertical drift gives the halo a living
           * plasma character without becoming another visible line.
           */
          const haloDrift =
            Math.sin(
              x * 2.4 -
                time * 1.7 +
                config.phase,
            ) *
            (
              0.004 +
              audio * 0.008
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y + haloDrift,
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.004
                  : 0.004
              ),
          );
        }

        attribute.needsUpdate = true;

        material.opacity =
          config.opacity *
          (
            0.92 +
            audio * 0.20
          );
      },
    );

    /*
     * Wider Ring 4 plasma atmosphere.
     * Same path as the main Ring 4 wave, softer and slightly
     * drifting so the glow reads as a plasma envelope.
     */
    ring4AtmosphereLines.forEach(
      ({
        config,
        geometry,
        material,
      }) => {
        const attribute =
          geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < PATH_POINTS;
          i++
        ) {
          const u =
            i /
            (PATH_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const p =
            sampleRing4Path(
              x,
              config.branch,
              config.phase,
              config.secondary,
              time,
              audio,
            );

          const drift =
            Math.sin(
              x * 1.35 -
                time * 1.10 +
                config.phase,
            ) *
            (
              0.010 +
              audio * 0.014
            );

          attribute.setXYZ(
            i,
            p.x,
            p.y + drift,
            p.z +
              config.zOffset +
              (
                config.branch > 0
                  ? -0.008
                  : 0.008
              ),
          );
        }

        attribute.needsUpdate = true;

        material.opacity =
          config.opacity *
          (
            0.72 +
            audio * 0.18
          );
      },
    );

    /*
     * Ring 4 plasma sparks.
     */
    {
      const {
        geometry,
        material,
        positions,
        seeds,
        spread,
        count,
      } = ring4PlasmaParticles;

      for (let i = 0; i < count; i++) {
        const u =
          (
            seeds[i] +
            time *
              (
                0.018 +
                audio * 0.050
              )
          ) % 1;

        const x =
          (u - 0.5) *
          FIELD_WIDTH;

        const p =
          sampleRing4Path(
            x,
            i % 2 === 0 ? 1 : -1,
            i % 2 === 0 ? 0.36 : 1.08,
            i % 3 === 0,
            time,
            audio,
          );

        positions[i * 3] =
          p.x;

        positions[i * 3 + 1] =
          p.y +
          Math.sin(
            time * 1.7 +
              seeds[i] * 33,
          ) *
            (
              0.008 +
              audio * 0.020
            );

        positions[i * 3 + 2] =
          p.z +
          (
            spread[i] -
            0.5
          ) *
            (
              0.028 +
              audio * 0.032
            );
      }

      geometry
        .getAttribute("position")
        .needsUpdate = true;

      material.opacity =
        0.14 +
        audio * 0.16;

      material.size =
        0.0085 +
        audio * 0.0045;
    }


    /*
     * Wide + outer Ring-4 halos.
     * They follow exactly the same crossing waveform.
     */
    [
      {
        set: ring4HaloWideLines,
        scale: 0.60,
        drift: 0.007,
      },
      {
        set: ring4HaloOuterLines,
        scale: 0.38,
        drift: 0.011,
      },
    ].forEach(
      ({
        set,
        scale,
        drift,
      }) => {
        set.forEach(
          ({
            config,
            geometry,
            material,
          }) => {
            const attribute =
              geometry.getAttribute(
                "position",
              ) as THREE.BufferAttribute;

            for (
              let i = 0;
              i < PATH_POINTS;
              i++
            ) {
              const u =
                i /
                (PATH_POINTS - 1);

              const x =
                (u - 0.5) *
                FIELD_WIDTH;

              const p =
                sampleRing4Path(
                  x,
                  config.branch,
                  config.phase,
                  config.secondary,
                  time,
                  audio,
                );

              const haloDrift =
                Math.sin(
                  x * 1.8 -
                    time * 1.35 +
                    config.phase,
                ) *
                (
                  drift +
                  audio * drift * 0.9
                );

              attribute.setXYZ(
                i,
                p.x,
                p.y + haloDrift,
                p.z +
                  config.zOffset +
                  (
                    config.branch > 0
                      ? -0.012
                      : 0.012
                  ),
              );
            }

            attribute.needsUpdate = true;

            material.opacity =
              config.opacity *
              (
                scale +
                audio * 0.10
              );
          },
        );
      },
    );

    gapVolumes.forEach(
      (volume) => {
        const position =
          volume.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        const uv =
          volume.geometry.getAttribute(
            "uv",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < GAP_POINTS;
          i++
        ) {
          const u =
            i /
            (GAP_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          /*
           * Bound the whole field by the same Ring-3 paths.
           */
          const upper =
            samplePath(
              x,
              1,
              0.25,
              false,
              time,
              audio,
            );

          const lower =
            samplePath(
              x,
              -1,
              0.85,
              false,
              time,
              audio,
            );

          for (
            let row = 0;
            row < GAP_ROWS;
            row++
          ) {
            const t =
              row /
              (GAP_ROWS - 1);

            const wobble =
              Math.sin(
                x * 2.0 +
                  time * 1.8 +
                  volume.phase +
                  t * 4.0,
              ) *
              (
                0.004 +
                audio * 0.012
              ) *
              (
                1 -
                Math.abs(
                  t - 0.5,
                )
              );

            const index =
              i * GAP_ROWS +
              row;

            position.setXYZ(
              index,
              THREE.MathUtils.lerp(
                upper.x,
                lower.x,
                t,
              ),
              THREE.MathUtils.lerp(
                upper.y,
                lower.y,
                t,
              ) + wobble,
              THREE.MathUtils.lerp(
                upper.z,
                lower.z,
                t,
              ) +
                0.012 +
                (
                  volume.phase *
                  0.01
                ),
            );

            uv.setXY(
              index,
              u,
              t,
            );
          }
        }

        position.needsUpdate = true;
        uv.needsUpdate = true;

        volume.material.uniforms
          .uTime.value = time;

        volume.material.uniforms
          .uAudio.value = audio;
      },
    );


    /*
     * RING 4 PLASMA BODY
     *
     * Exact Ring-4 path controls the volume. The field flows with
     * the same wave and orbital transition as the foundation lines.
     */
    ring4GapVolumes.forEach(
      (volume) => {
        const position =
          volume.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;

        const uv =
          volume.geometry.getAttribute(
            "uv",
          ) as THREE.BufferAttribute;

        for (
          let i = 0;
          i < RING4_GAP_POINTS;
          i++
        ) {
          const u =
            i /
            (RING4_GAP_POINTS - 1);

          const x =
            (u - 0.5) *
            FIELD_WIDTH;

          const upper =
            sampleRing4Path(
              x,
              1,
              volume.phase,
              false,
              time,
              audio,
            );

          const lower =
            sampleRing4Path(
              x,
              -1,
              volume.phase + 0.16,
              false,
              time,
              audio,
            );

          for (
            let row = 0;
            row < RING4_GAP_ROWS;
            row++
          ) {
            const t =
              row /
              (RING4_GAP_ROWS - 1);

            /*
             * Small local plasma breathing term. It does not
             * define the wave direction; the Ring-4 paths do.
             */
            const bodyWave =
              Math.sin(
                x * 2.0 -
                  time * 1.45 +
                  volume.phase +
                  t * 5.0,
              ) *
              (
                0.006 +
                audio * 0.018
              ) *
              (
                1 -
                Math.abs(
                  t - 0.5,
                ) * 0.75
              );

            const index =
              i *
                RING4_GAP_ROWS +
              row;

            position.setXYZ(
              index,
              THREE.MathUtils.lerp(
                upper.x,
                lower.x,
                t,
              ),
              THREE.MathUtils.lerp(
                upper.y,
                lower.y,
                t,
              ) + bodyWave,
              THREE.MathUtils.lerp(
                upper.z,
                lower.z,
                t,
              ) + 0.034,
            );

            uv.setXY(
              index,
              u,
              t,
            );
          }
        }

        position.needsUpdate =
          true;

        uv.needsUpdate =
          true;

        volume.material.uniforms
          .uTime.value =
          time;

        volume.material.uniforms
          .uAudio.value =
          audio;
      },
    );

    {
      const {
        geometry,
        material,
        positions,
        phase,
        width,
        count,
      } = ring4GapParticles;

      for (
        let i = 0;
        i < count;
        i++
      ) {
        const flow =
          (
            phase[i] +
            time *
              (
                0.045 +
                audio * 0.16
              )
          ) % 1;

        const x =
          (
            flow - 0.5
          ) *
          FIELD_WIDTH;

        const upper =
          sampleRing4Path(
            x,
            1,
            0.18,
            false,
            time,
            audio,
          );

        const lower =
          sampleRing4Path(
            x,
            -1,
            0.72,
            false,
            time,
            audio,
          );

        const band =
          0.10 +
          width[i] *
            0.80;

        positions[
          i * 3
        ] =
          THREE.MathUtils.lerp(
            upper.x,
            lower.x,
            band,
          );

        positions[
          i * 3 + 1
        ] =
          THREE.MathUtils.lerp(
            upper.y,
            lower.y,
            band,
          ) +
          Math.sin(
            time * 1.3 +
              phase[i] * 40,
          ) *
            (
              0.006 +
              audio * 0.018
            );

        positions[
          i * 3 + 2
        ] =
          THREE.MathUtils.lerp(
            upper.z,
            lower.z,
            band,
          ) +
          0.034 +
          (
            width[i] -
            0.5
          ) *
            (
              0.016 +
              audio * 0.024
            );
      }

      geometry
        .getAttribute(
          "position",
        )
        .needsUpdate =
        true;

      material.opacity =
        0.18 +
        audio * 0.22;

      material.size =
        0.0095 +
        audio * 0.0055;
    }

    const {
      geometry,
      material,
      positions,
      phase,
      width,
    } = particles;

    for (
      let i = 0;
      i < GAP_PARTICLES;
      i++
    ) {
      const flow =
        (
          phase[i] +
          time *
            (
              0.045 +
              audio * 0.18
            )
        ) % 1;

      const x =
        (
          flow -
          0.5
        ) *
        FIELD_WIDTH;

      const upper =
        samplePath(
          x,
          1,
          0.2,
          false,
          time,
          audio,
        );

      const lower =
        samplePath(
          x,
          -1,
          0.7,
          false,
          time,
          audio,
        );

      const band =
        0.08 +
        width[i] * 0.84;

      positions[i * 3] =
        THREE.MathUtils.lerp(
          upper.x,
          lower.x,
          band,
        );

      positions[i * 3 + 1] =
        THREE.MathUtils.lerp(
          upper.y,
          lower.y,
          band,
        ) +
        Math.sin(
          time * 1.3 +
            phase[i] * 40,
        ) *
          (
            0.008 +
            audio * 0.02
          );

      positions[i * 3 + 2] =
        THREE.MathUtils.lerp(
          upper.z,
          lower.z,
          band,
        ) +
        (
          width[i] -
          0.5
        ) *
          (
            0.020 +
            audio * 0.03
          );
    }

    geometry
      .getAttribute(
        "position",
      )
      .needsUpdate = true;

    material.opacity =
      0.22 +
      audio * 0.24;

    material.size =
      0.011 +
      audio * 0.0065;
  });

  useEffect(() => {
    return () => {
      lines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      gapVolumes.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4Lines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4GlowLines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4AtmosphereLines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4HaloWideLines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4HaloOuterLines.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );


      ring4GapVolumes.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      ring4GapParticles.geometry.dispose();
      ring4GapParticles.material.dispose();

      verticalRing3Shells.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      verticalRing4Shells.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );

      verticalPlasmaParticles.geometry.dispose();
      verticalPlasmaParticles.material.dispose();

      ring4PlasmaParticles.geometry.dispose();
      ring4PlasmaParticles.material.dispose();

      particles.geometry.dispose();
      particles.material.dispose();
    };
  }, [
    lines,
    ring3GlowLines,
    ring3AtmosphereLines,
    ring3HaloWideLines,
    ring3HaloOuterLines,
    ring4Lines,
    ring4GlowLines,
    ring4AtmosphereLines,
    ring4HaloWideLines,
    ring4HaloOuterLines,
    ring4PlasmaParticles,
    gapVolumes,
    ring4GapVolumes,
    ring4GapParticles,
    particles,
  ]);

  return (
    <group>
      {verticalRing4ShellObjects.map(
        (
          line,
          index,
        ) => (
          <primitive
            key={`vertical-ring4-shell-${index}`}
            object={line}
          />
        ),
      )}

      {verticalRing3ShellObjects.map(
        (
          line,
          index,
        ) => (
          <primitive
            key={`vertical-ring3-shell-${index}`}
            object={line}
          />
        ),
      )}

      <points
        geometry={
          verticalPlasmaParticles.geometry
        }
        material={
          verticalPlasmaParticles.material
        }
      />

      {gapVolumes.map(
        (volume, index) => (
          <mesh
            key={`ring3-gap-volume-${index}`}
            geometry={
              volume.geometry
            }
            material={
              volume.material
            }
            frustumCulled={false}
          />
        ),
      )}

      <points
        geometry={
          particles.geometry
        }
        material={
          particles.material
        }
      />

      {ring3HaloOuterLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring3-halo-outer-${index}`}
            object={line}
          />
        ),
      )}

      {ring3HaloWideLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring3-halo-wide-${index}`}
            object={line}
          />
        ),
      )}

      {ring3AtmosphereLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring3-atmosphere-${index}`}
            object={line}
          />
        ),
      )}

      {ring3GlowLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring3-glow-${index}`}
            object={line}
          />
        ),
      )}

      {lines.map(
        ({ line }, index) => (
          <primitive
            key={`ring3-line-${index}`}
            object={line}
          />
        ),
      )}

      {ring4HaloOuterLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring4-halo-outer-${index}`}
            object={line}
          />
        ),
      )}

      {ring4HaloWideLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring4-halo-wide-${index}`}
            object={line}
          />
        ),
      )}

      {ring4AtmosphereLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring4-atmosphere-${index}`}
            object={line}
          />
        ),
      )}

      {ring4GlowLines.map(
        ({ line }, index) => (
          <primitive
            key={`ring4-glow-${index}`}
            object={line}
          />
        ),
      )}

      <points
        geometry={
          ring4PlasmaParticles.geometry
        }
        material={
          ring4PlasmaParticles.material
        }
      />

      {ring4GapVolumes.map(
        (volume, index) => (
          <mesh
            key={`ring4-gap-volume-${index}`}
            geometry={
              volume.geometry
            }
            material={
              volume.material
            }
            frustumCulled={false}
            renderOrder={3}
          />
        ),
      )}

      <points
        geometry={
          ring4GapParticles.geometry
        }
        material={
          ring4GapParticles.material
        }
        renderOrder={3}
      />

      {ring4Lines.map(
        ({ line }, index) => (
          <primitive
            key={`ring4-line-${index}`}
            object={line}
          />
        ),
      )}
    </group>
  );
}