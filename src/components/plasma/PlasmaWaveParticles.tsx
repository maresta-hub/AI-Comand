"use client";
import { seededRandom } from "./seededRandom";

import {
  useEffect,
  useRef,
  useMemo,
} from "react";

import { useFrame } from "@react-three/fiber";

import * as THREE from "three";


interface PlasmaWaveParticlesProps {
  audioLevel?: number;
}

/* =========================================================
   V7.1
   ---------------------------------------------------------
   DENSE PARTICLE WAVEFIELD
   - secondary particle population
   - follows broad energy field
   - denser around core
   - variable particle size / brightness
   - subtle blue-cyan-violet spectrum
========================================================= */

const WAVE_PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  attribute float aSeed;
  attribute float aCapture;
  attribute float aBranch;
  attribute float aSize;

  varying float vEnergy;
  varying float vCapture;
  varying float vDepth;

  void main() {
    vec3 transformed =
      position;

    float center =
      exp(
        -pow(
          abs(position.x) / 2.05,
          2.0
        )
      );

    float wave =
      sin(
        position.x * 1.30 -
        uTime * 0.42 +
        aSeed
      );

    float waveFine =
      sin(
        position.x * 3.70 +
        uTime * 0.66 +
        aSeed * 1.7
      );

    /*
     * Secondary field motion.
     */
    transformed.y +=
      aBranch *
      center *
      (
        0.018 +
        wave * 0.022 +
        waveFine * 0.006
      );

    /*
     * Depth envelope.
     */
    transformed.z +=
      aBranch *
      center *
      (
        0.06 +
        aCapture * 0.045
      );

    transformed.z +=
      sin(
        uTime * 1.15 +
        aSeed
      ) *
      center *
      0.010;

    vEnergy =
      clamp(
        center *
        (
          0.78 +
          aCapture * 0.32
        ),
        0.0,
        1.0
      );

    vCapture =
      aCapture;

    vDepth =
      transformed.z;

    vec4 mvPosition =
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );

    float pulse =
      0.86 +
      0.18 *
      sin(
        uTime * 2.0 +
        aSeed * 0.7
      );

    float audioGain =
      1.0 +
      uAudio * 0.35;

    gl_PointSize =
      aSize *
      pulse *
      audioGain *
      (
        1.0 +
        center * 0.65
      );

    gl_Position =
      projectionMatrix *
      mvPosition;
  }
`;

const WAVE_PARTICLE_FRAGMENT = /* glsl */ `
  uniform float uTime;

  varying float vEnergy;
  varying float vCapture;
  varying float vDepth;

  void main() {
    vec2 p =
      gl_PointCoord -
      0.5;

    float r =
      length(p);

    /*
     * Soft luminous particle.
     */
    float core =
      1.0 -
      smoothstep(
        0.0,
        0.42,
        r
      );

    float halo =
      1.0 -
      smoothstep(
        0.15,
        0.50,
        r
      );

    float shimmer =
      0.82 +
      0.18 *
      sin(
        uTime * 2.3 +
        vEnergy * 8.0
      );

    vec3 blue =
      vec3(
        0.02,
        0.18,
        0.70
      );

    vec3 cyan =
      vec3(
        0.12,
        0.72,
        1.0
      );

    vec3 violet =
      vec3(
        0.34,
        0.08,
        0.86
      );

    vec3 color =
      mix(
        blue,
        cyan,
        vEnergy
      );

    color =
      mix(
        color,
        violet,
        vCapture * 0.24
      );

    color *=
      shimmer;

    float alpha =
      (
        core * 0.76 +
        halo * 0.20
      ) *
      (
        0.35 +
        vEnergy * 0.65
      );

    /*
     * Rear particles stay quieter.
     */
    alpha *=
      0.82 +
      smoothstep(
        -0.10,
        0.10,
        vDepth
      ) * 0.18;

    if (
      alpha <
      0.004
    ) {
      discard;
    }

    gl_FragColor =
      vec4(
        color,
        alpha
      );
  }
`;

export default function PlasmaWaveParticles({
  audioLevel = 0,
}: PlasmaWaveParticlesProps) {
  const data =
    useMemo(() => {
      const random = seededRandom(174989);
      const count =
        3200;

      const positions =
        new Float32Array(
          count * 3
        );

      const branch =
        new Float32Array(
          count
        );

      const seed =
        new Float32Array(
          count
        );

      const capture =
        new Float32Array(
          count
        );

      const size =
        new Float32Array(
          count
        );

      for (
        let i = 0;
        i < count;
        i++
      ) {
        const x =
          (
            random() -
            0.5
          ) * 10.8;

        const center =
          Math.exp(
            -Math.pow(
              Math.abs(x) /
                2.05,
              2
            )
          );

        const isInner =
          random() >
          0.72;

        const sign =
          random() >
          0.5
            ? 1
            : -1;

        const radius =
          isInner
            ? 0.20 +
              random() * 0.14
            : 0.36 +
              random() * 0.38;

        const wave =
          Math.sin(
            x * 1.30 +
            random() * 6.28
          );

        const y =
          sign *
          radius *
          center *
          (
            isInner
              ? 0.90
              : 0.66
          ) +
          wave *
          center *
          0.035 +
          (
            random() -
            0.5
          ) *
          (
            isInner
              ? 0.018
              : 0.045
          );

        const z =
          sign *
          center *
          (
            isInner
              ? 0.075
              : 0.11
          ) +
          (
            random() -
            0.5
          ) *
          (
            0.05 +
            center * 0.11
          );

        positions[
          i * 3
        ] = x;

        positions[
          i * 3 + 1
        ] = y;

        positions[
          i * 3 + 2
        ] = z;

        branch[i] =
          sign;

        seed[i] =
          random() *
          100.0;

        capture[i] =
          isInner
            ? 1
            : 0;

        size[i] =
          (
            isInner
              ? 0.55 +
                random() * 0.75
              : 0.38 +
                random() * 0.62
          );
      }

      return {
        count,
        positions,
        branch,
        seed,
        capture,
        size,
      };
    }, []);

  const geometry =
    useMemo(() => {
      const g =
        new THREE.BufferGeometry();

      g.setAttribute(
        "position",
        new THREE.BufferAttribute(
          data.positions,
          3
        )
      );

      g.setAttribute(
        "aBranch",
        new THREE.BufferAttribute(
          data.branch,
          1
        )
      );

      g.setAttribute(
        "aSeed",
        new THREE.BufferAttribute(
          data.seed,
          1
        )
      );

      g.setAttribute(
        "aCapture",
        new THREE.BufferAttribute(
          data.capture,
          1
        )
      );

      g.setAttribute(
        "aSize",
        new THREE.BufferAttribute(
          data.size,
          1
        )
      );

      return g;
    }, [data]);

  const material =
    useMemo(() => {
      return new THREE.ShaderMaterial({
        vertexShader:
          WAVE_PARTICLE_VERTEX,

        fragmentShader:
          WAVE_PARTICLE_FRAGMENT,

        transparent:
          true,

        depthWrite:
          false,

        depthTest:
          true,

        blending:
          THREE.AdditiveBlending,

        vertexColors:
          false,

        uniforms: {
          uTime: {
            value: 0,
          },

          uAudio: {
            value: 0,
          },
        },
      });
    }, []);

  // These persistent Three.js resources are updated by the render loop.
  const runtimeRef = useRef({ material });
  useFrame((state) => {
    const { material } = runtimeRef.current;
    material.uniforms
      .uTime.value =
      state.clock.getElapsedTime();

    material.uniforms
      .uAudio.value =
      THREE.MathUtils.lerp(
        material.uniforms
          .uAudio.value,
        THREE.MathUtils.clamp(
          audioLevel,
          0,
          1
        ),
        0.08
      );
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [
    geometry,
    material,
  ]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}