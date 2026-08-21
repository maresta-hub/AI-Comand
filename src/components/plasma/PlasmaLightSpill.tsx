"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo } from "react";

interface PlasmaLightSpillProps {
  audioLevel?: number;
}

/* =========================================================
   V7.5
   ---------------------------------------------------------
   LOCAL CORE / PLASMA GLOW
   - removes detached background light blobs
   - glow stays locked to plasma/core envelope
   - no spotlight / shaft / free-floating beam
   - soft horizontal plasma spill
   - subtle rotating core halo
========================================================= */

const SPILL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 transformed =
      position;

    transformed.z +=
      sin(uTime * 0.8) * 0.002 +
      uAudio * 0.005;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const SPILL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying vec2 vUv;

  float radialGlow(
    float r,
    float radius,
    float width
  ) {
    return exp(
      -pow(
        (r - radius) / width,
        2.0
      )
    );
  }

  float organicRadius(
    float r,
    float angle,
    float time
  ) {
    return
      r +
      sin(angle * 7.0 + time * 0.6) * 0.018 +
      sin(angle * 13.0 - time * 0.42) * 0.010;
  }

  void main() {
    vec2 p =
      (vUv - 0.5) * 2.0;

    float r =
      length(p);

    float angle =
      atan(p.y, p.x);

    float rr =
      organicRadius(
        r,
        angle,
        uTime
      );

    /*
     * Core-localized haze.
     */
    float core =
      exp(
        -pow(
          rr / 0.42,
          2.0
        )
      );

    float innerShell =
      radialGlow(
        rr,
        0.34,
        0.09
      );

    float midShell =
      radialGlow(
        rr,
        0.52,
        0.13
      );

    float outerShell =
      radialGlow(
        rr,
        0.70,
        0.17
      );

    /*
     * Horizontal spill follows the plasma waist,
     * but fades quickly away from the core.
     */
    float horizontal =
      exp(
        -pow(
          p.y / 0.15,
          2.0
        )
      ) *
      exp(
        -pow(
          abs(p.x) / 0.92,
          2.1
        )
      );

    float horizontalSoft =
      exp(
        -pow(
          p.y / 0.27,
          2.0
        )
      ) *
      exp(
        -pow(
          abs(p.x) / 1.02,
          2.0
        )
      );

    /*
     * Gentle rotating halo modulation only inside
     * the core envelope.
     */
    float rotating =
      0.5 +
      0.5 *
      sin(
        angle * 6.0 -
        uTime * 0.72
      );

    float energy =
      core * 0.24 +
      innerShell * 0.30 +
      midShell * 0.18 +
      outerShell * 0.08 +
      horizontal * 0.30 +
      horizontalSoft * 0.10;

    energy *=
      0.88 +
      rotating * 0.12;

    energy *=
      1.0 +
      uAudio * 0.38;

    vec3 blue =
      vec3(
        0.0,
        0.10,
        0.52
      );

    vec3 cyan =
      vec3(
        0.0,
        0.54,
        0.92
      );

    vec3 electric =
      vec3(
        0.18,
        0.78,
        1.0
      );

    vec3 violet =
      vec3(
        0.28,
        0.05,
        0.78
      );

    vec3 color =
      mix(
        blue,
        cyan,
        clamp(
          energy * 0.78,
          0.0,
          1.0
        )
      );

    color +=
      electric *
      (
        innerShell * 0.16 +
        horizontal * 0.18 +
        core * 0.10
      );

    color +=
      violet *
      outerShell *
      0.10;

    float alpha =
      energy *
      0.22 *
      (
        0.86 +
        uAudio * 0.20
      );

    /*
     * Hard outer falloff prevents detached patches.
     */
    alpha *=
      1.0 -
      smoothstep(
        0.78,
        0.96,
        rr
      );

    if (
      alpha <
      0.003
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

export default function PlasmaLightSpill({
  audioLevel = 0,
}: PlasmaLightSpillProps) {
  const layers =
    useMemo(() => {
      const configs = [
        {
          scale: 0.92,
          z: -0.040,
          opacity: 1.0,
        },
        {
          scale: 1.05,
          z: -0.052,
          opacity: 0.42,
        },
      ];

      return configs.map(
        ({
          scale,
          z,
        }) => {
          const geometry =
            new THREE.PlaneGeometry(
              2.30 * scale,
              2.30 * scale,
              1,
              1,
            );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                SPILL_VERTEX_SHADER,

              fragmentShader:
                SPILL_FRAGMENT_SHADER,

              transparent:
                true,

              depthWrite:
                false,

              depthTest:
                false,

              blending:
                THREE.AdditiveBlending,

              side:
                THREE.DoubleSide,

              uniforms: {
                uTime: {
                  value: 0,
                },

                uAudio: {
                  value: 0,
                },
              },
            });

          const mesh =
            new THREE.Mesh(
              geometry,
              material,
            );

          mesh.position.z =
            z;

          mesh.frustumCulled =
            false;

          return {
            geometry,
            material,
            mesh,
          };
        },
      );
    }, []);

  useFrame((state) => {
    const time =
      state.clock.getElapsedTime();

    const audio =
      THREE.MathUtils.clamp(
        audioLevel,
        0,
        1,
      );

    layers.forEach(
      ({
        material,
      }) => {
        material.uniforms
          .uTime.value =
          time;

        material.uniforms
          .uAudio.value =
          THREE.MathUtils.lerp(
            material.uniforms
              .uAudio.value,
            audio,
            0.07,
          );
      },
    );
  });

  useEffect(() => {
    return () => {
      layers.forEach(
        ({
          geometry,
          material,
        }) => {
          geometry.dispose();
          material.dispose();
        },
      );
    };
  }, [
    layers,
  ]);

  return (
    <group
      renderOrder={-10}
    >
      {layers.map(
        ({
          mesh,
        }, index) => (
          <primitive
            key={
              `local-light-spill-${index}`
            }
            object={mesh}
          />
        ),
      )}
    </group>
  );
}