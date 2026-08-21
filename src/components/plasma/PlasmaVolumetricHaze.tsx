"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo } from "react";

interface PlasmaVolumetricHazeProps {
  audioLevel?: number;
}

/* =========================================================
   V7.2
   ---------------------------------------------------------
   VOLUMETRIC ENERGY HAZE
   - several soft translucent field layers
   - broad core-centered energy volume
   - follows the horizontal plasma topology
   - subtle depth/parallax
   - low opacity to avoid muddying the plasma
========================================================= */

const HAZE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;
  uniform float uBand;

  varying float vDensity;
  varying float vCore;
  varying float vDepth;

  void main() {
    float x =
      position.x;

    float core =
      exp(
        -pow(
          x / 1.90,
          2.0
        )
      );

    float broad =
      exp(
        -pow(
          x / 3.10,
          2.0
        )
      );

    float wave1 =
      sin(
        x * 1.10 -
        uTime * 0.34 +
        uSeed
      );

    float wave2 =
      sin(
        x * 2.30 +
        uTime * 0.25 +
        uSeed * 1.4
      );

    float wave3 =
      sin(
        x * 4.70 -
        uTime * 0.52 +
        uSeed * 0.63
      );

    float yEnvelope =
      0.10 +
      core * 0.34 +
      broad * 0.08;

    float y =
      (
        wave1 * 0.60 +
        wave2 * 0.28 +
        wave3 * 0.10
      ) *
      yEnvelope *
      uBand;

    y +=
      sin(
        x * 1.65 +
        uTime * 0.40 +
        uSeed
      ) *
      core *
      0.035;

    float z =
      uBand *
      (
        0.12 +
        core * 0.20
      );

    z +=
      sin(
        x * 1.45 -
        uTime * 0.28 +
        uSeed
      ) *
      core *
      0.055;

    y +=
      uBand *
      core *
      uAudio *
      0.055;

    z +=
      core *
      uAudio *
      0.025;

    vCore =
      core;

    vDepth =
      z;

    vDensity =
      clamp(
        core * 0.90 +
        broad * 0.22,
        0.0,
        1.0
      );

    vec3 transformed =
      position;

    transformed.y =
      y;

    transformed.z =
      z;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const HAZE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;

  varying float vDensity;
  varying float vCore;
  varying float vDepth;

  void main() {
    float slowPulse =
      0.88 +
      0.12 *
      sin(
        uTime * 0.95 +
        uSeed
      );

    float drift =
      0.84 +
      0.16 *
      sin(
        uTime * 0.50 +
        vDepth * 7.0 +
        uSeed * 0.8
      );

    vec3 deepBlue =
      vec3(
        0.0,
        0.012,
        0.08
      );

    vec3 blue =
      vec3(
        0.0,
        0.10,
        0.45
      );

    vec3 cyan =
      vec3(
        0.0,
        0.38,
        0.78
      );

    vec3 violet =
      vec3(
        0.20,
        0.035,
        0.55
      );

    float energy =
      clamp(
        vDensity *
        slowPulse *
        drift *
        (
          0.74 +
          uAudio * 0.34
        ),
        0.0,
        1.0
      );

    vec3 color =
      mix(
        deepBlue,
        blue,
        energy * 0.72
      );

    color =
      mix(
        color,
        cyan,
        energy * 0.50
      );

    color +=
      violet *
      vCore *
      0.14;

    /*
     * Very soft opacity. This is atmosphere, not a ribbon.
     */
    float alpha =
      (
        0.018 +
        energy * 0.095 +
        vCore * 0.035
      ) *
      (
        0.78 +
        uAudio * 0.20
      );

    alpha *=
      0.88 +
      0.12 *
      smoothstep(
        -0.12,
        0.16,
        vDepth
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

export default function PlasmaVolumetricHaze({
  audioLevel = 0,
}: PlasmaVolumetricHazeProps) {
  const layers =
    useMemo(() => {
      const configs = [
        {
          band: 1.00,
          seed: 41.0,
        },
        {
          band: -0.78,
          seed: 47.0,
        },
        {
          band: 0.62,
          seed: 53.0,
        },
        {
          band: -0.48,
          seed: 61.0,
        },
      ];

      const width =
        34.0;

      return configs.map(
        ({
          band,
          seed,
        }) => {
          const geometry =
            new THREE.PlaneGeometry(
              width,
              3.0,
              420,
              24,
            );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                HAZE_VERTEX_SHADER,

              fragmentShader:
                HAZE_FRAGMENT_SHADER,

              transparent:
                true,

              depthWrite:
                false,

              depthTest:
                true,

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

                uSeed: {
                  value: seed,
                },

                uBand: {
                  value: band,
                },
              },
            });

          const mesh =
            new THREE.Mesh(
              geometry,
              material,
            );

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
            0.06,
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
    <group>
      {layers.map(
        ({
          mesh,
        }, index) => (
          <primitive
            key={
              `volumetric-haze-${index}`
            }
            object={
              mesh
            }
          />
        ),
      )}
    </group>
  );
}