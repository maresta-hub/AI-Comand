"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo } from "react";

interface PlasmaEnergyFieldProps {
  audioLevel?: number;
}

/* =========================================================
   V7.0
   ---------------------------------------------------------
   SECONDARY ENERGY FIELD
   - broad surrounding wavefield
   - multiple orbital bands
   - radial modulation
   - low-density volumetric-style haze
   - intentionally subordinate to the core/plasma body
========================================================= */

const ENERGY_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;
  uniform float uRadius;
  uniform float uBranch;

  varying float vField;
  varying float vCenter;
  varying float vArc;

  void main() {
    float x =
      position.x;

    float center =
      exp(
        -pow(
          abs(x) / 1.90,
          2.0
        )
      );

    float broad =
      exp(
        -pow(
          x / 2.75,
          2.0
        )
      );

    float waveA =
      sin(
        x * 1.35 -
        uTime * 0.42 +
        uSeed
      );

    float waveB =
      sin(
        x * 2.85 +
        uTime * 0.30 +
        uSeed * 1.7
      );

    float waveC =
      sin(
        x * 5.10 -
        uTime * 0.68 +
        uSeed * 0.43
      );

    float envelope =
      0.030 +
      center * 0.070 +
      broad * 0.025;

    float orbital =
      uBranch *
      uRadius *
      (
        center * 0.68 +
        broad * 0.24
      );

    float y =
      orbital +
      waveA *
      envelope *
      0.78 +
      waveB *
      envelope *
      0.34 +
      waveC *
      center *
      0.012;

    float localArc =
      sin(
        x * 1.85 +
        uTime * 0.22 +
        uSeed
      ) *
      center;

    float z =
      uBranch *
      (
        0.09 +
        center * 0.16
      ) +
      localArc *
      0.045;

    /*
     * Audio subtly expands the field.
     */
    y +=
      uBranch *
      center *
      uAudio *
      0.032;

    z +=
      uAudio *
      center *
      0.020;

    vField =
      clamp(
        center * 0.88 +
        broad * 0.30,
        0.0,
        1.0
      );

    vCenter =
      center;

    vArc =
      0.5 +
      0.5 *
      localArc;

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

const ENERGY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;

  varying float vField;
  varying float vCenter;
  varying float vArc;

  void main() {
    float pulse =
      0.86 +
      0.14 *
      sin(
        uTime * 1.15 +
        uSeed
      );

    float spectral =
      0.5 +
      0.5 *
      sin(
        uTime * 0.35 +
        uSeed * 1.7
      );

    vec3 deepBlue =
      vec3(
        0.0,
        0.03,
        0.18
      );

    vec3 blue =
      vec3(
        0.0,
        0.18,
        0.62
      );

    vec3 cyan =
      vec3(
        0.03,
        0.56,
        0.90
      );

    vec3 violet =
      vec3(
        0.25,
        0.06,
        0.72
      );

    float energy =
      clamp(
        vField * pulse *
        (
          0.78 +
          uAudio * 0.40
        ),
        0.0,
        1.0
      );

    vec3 color =
      mix(
        deepBlue,
        blue,
        energy * 0.60
      );

    color =
      mix(
        color,
        cyan,
        energy * 0.54
      );

    color +=
      violet *
      (
        spectral *
        vCenter *
        0.18
      );

    /*
     * Alpha is intentionally low.
     * This layer is atmosphere, not the hero.
     */
    float alpha =
      (
        0.035 +
        vField * 0.085 +
        vArc * 0.025
      ) *
      (
        0.80 +
        uAudio * 0.28
      );

    alpha *=
      smoothstep(
        0.02,
        0.20,
        vField
      );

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

export default function PlasmaEnergyField({
  audioLevel = 0,
}: PlasmaEnergyFieldProps) {
  const layers =
    useMemo(() => {
      const configs = [
        {
          branch: 1,
          radius: 0.72,
          seed: 11.0,
          y: 0,
        },
        {
          branch: -1,
          radius: 0.64,
          seed: 16.0,
          y: 0,
        },
        {
          branch: 1,
          radius: 0.88,
          seed: 21.0,
          y: 0,
        },
        {
          branch: -1,
          radius: 0.96,
          seed: 27.0,
          y: 0,
        },
        {
          branch: 1,
          radius: 1.12,
          seed: 34.0,
          y: 0,
        },
      ];

      const FIELD_WIDTH =
        36.0;

      const SEGMENTS =
        420;

      return configs.map(
        ({
          branch,
          radius,
          seed,
        }) => {
          const geometry =
            new THREE.PlaneGeometry(
              FIELD_WIDTH,
              1.80,
              SEGMENTS,
              20,
            );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                ENERGY_VERTEX_SHADER,

              fragmentShader:
                ENERGY_FRAGMENT_SHADER,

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

                uRadius: {
                  value: radius,
                },

                uBranch: {
                  value: branch,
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
            0.08,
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
              `energy-field-${index}`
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