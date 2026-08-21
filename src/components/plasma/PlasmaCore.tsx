"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMemo } from "react";

interface PlasmaCoreProps {
  audioLevel?: number;
}

/* =========================================================
   V6.6
   ---------------------------------------------------------
   CORE / FILAMENT SEPARATION
   - keeps V6.5 organic rotor
   - strengthens dark central cavity
   - creates clearer shell hierarchy
   - filament interaction is handled by PlasmaFilaments
========================================================= */

const CORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 transformed = position;

    transformed.z +=
      sin(uTime * 1.65) * 0.006 +
      sin(uTime * 3.10) * 0.003 +
      uAudio * 0.014;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying vec2 vUv;

  float angularDistance(
    float a,
    float b
  ) {
    return abs(
      atan(
        sin(a - b),
        cos(a - b)
      )
    );
  }

  float arc(
    float radius,
    float targetRadius,
    float thickness
  ) {
    float d =
      abs(
        radius -
        targetRadius
      );

    return
      1.0 -
      smoothstep(
        thickness,
        thickness + 0.014,
        d
      );
  }

  float hotspot(
    float angle,
    float center,
    float width
  ) {
    float d =
      angularDistance(
        angle,
        center
      );

    return exp(
      -pow(
        d / width,
        2.0
      )
    );
  }

  float segmentMask(
    float angle,
    float speed,
    float phase
  ) {
    float wave =
      sin(
        angle * 8.0 -
        uTime * speed +
        phase
      );

    float secondary =
      sin(
        angle * 13.0 +
        uTime * speed * 0.41 +
        phase * 0.7
      );

    return
      0.18 +
      0.82 *
      smoothstep(
        -0.18,
        0.42,
        wave * 0.78 +
        secondary * 0.22
      );
  }

  float organicRadius(
    float radius,
    float angle,
    float time
  ) {
    return
      radius
      + sin(
          angle * 7.0 +
          time * 0.76
        ) * 0.016
      + sin(
          angle * 13.0 -
          time * 0.49
        ) * 0.011
      + sin(
          angle * 23.0 +
          time * 0.29
        ) * 0.005;
  }

  void main() {
    vec2 p =
      (vUv - 0.5) *
      2.0;

    float radius =
      length(p);

    float angle =
      atan(
        p.y,
        p.x
      );

    float rr =
      organicRadius(
        radius,
        angle,
        uTime
      );

    /*
     * Dark cavity is deliberately larger
     * so the white core is visually isolated.
     */
    float cavity =
      1.0 -
      smoothstep(
        0.18,
        0.34,
        rr
      );

    float arcA =
      arc(
        rr,
        0.30,
        0.008
      );

    float arcB =
      arc(
        rr,
        0.43,
        0.010
      );

    float arcC =
      arc(
        rr,
        0.61,
        0.008
      );

    float maskA =
      segmentMask(
        angle,
        1.85,
        0.0
      );

    float maskB =
      segmentMask(
        angle,
        -1.15,
        1.8
      );

    float maskC =
      segmentMask(
        angle,
        0.72,
        3.5
      );

    float segmentedA =
      arcA *
      (
        0.16 +
        0.84 * maskA
      );

    float segmentedB =
      arcB *
      (
        0.14 +
        0.86 * maskB
      );

    float segmentedC =
      arcC *
      (
        0.12 +
        0.88 * maskC
      );

    float hotspotA =
      hotspot(
        angle,
        uTime * 1.85,
        0.050
      );

    float hotspotB =
      hotspot(
        angle,
        -uTime * 1.15 + 2.2,
        0.040
      );

    float hotspotC =
      hotspot(
        angle,
        uTime * 0.72 + 4.1,
        0.032
      );

    float streaks =
      segmentedA *
      hotspotA *
      1.55
      +
      segmentedB *
      hotspotB *
      1.30
      +
      segmentedC *
      hotspotC *
      1.05;

    float softEnergy =
      exp(
        -pow(
          abs(rr - 0.30) /
          0.030,
          2.0
        )
      ) * 0.08
      +
      exp(
        -pow(
          abs(rr - 0.43) /
          0.040,
          2.0
        )
      ) * 0.10
      +
      exp(
        -pow(
          abs(rr - 0.61) /
          0.045,
          2.0
        )
      ) * 0.065;

    /*
     * A small radial energy pulse around the rotor,
     * but not inside the cavity.
     */
    float radial =
      pow(
        max(
          0.0,
          sin(
            angle * 16.0 -
            uTime * 0.50
          )
        ),
        20.0
      ) *
      exp(
        -pow(
          (rr - 0.48) /
          0.30,
          2.0
        )
      ) *
      (
        0.06 +
        uAudio * 0.10
      );

    float shellEnergy =
      (
        segmentedA * 0.84 +
        segmentedB * 0.94 +
        segmentedC * 0.68 +
        streaks * 0.38 +
        softEnergy +
        radial
      ) *
      (
        0.92 +
        0.08 *
        sin(uTime * 2.1)
      ) *
      (
        1.0 +
        uAudio * 0.42
      );

    shellEnergy *=
      1.0 -
      cavity * 0.995;

    vec3 blue =
      vec3(
        0.0,
        0.10,
        0.52
      );

    vec3 cyan =
      vec3(
        0.0,
        0.52,
        0.92
      );

    vec3 electric =
      vec3(
        0.18,
        0.80,
        1.0
      );

    vec3 violet =
      vec3(
        0.28,
        0.05,
        0.80
      );

    vec3 white =
      vec3(
        0.82,
        0.98,
        1.0
      );

    float energy =
      clamp(
        shellEnergy,
        0.0,
        1.0
      );

    vec3 color =
      mix(
        blue,
        cyan,
        energy * 0.60
      );

    color +=
      electric *
      (
        segmentedA * 0.20 +
        segmentedB * 0.25 +
        streaks * 0.44
      );

    color +=
      violet *
      (
        segmentedC * 0.19 +
        hotspotC * 0.10
      );

    color +=
      white *
      (
        streaks * 0.44 +
        hotspotA * segmentedA * 0.18 +
        hotspotB * segmentedB * 0.15
      );

    color *=
      1.0 -
      cavity * 0.78;

    float alpha =
      (
        segmentedA * 0.22 +
        segmentedB * 0.27 +
        segmentedC * 0.17 +
        softEnergy * 0.34 +
        streaks * 0.30 +
        radial * 0.10
      ) *
      (
        0.86 +
        uAudio * 0.24
      );

    alpha *=
      1.0 -
      smoothstep(
        0.84,
        1.02,
        radius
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

export default function PlasmaCore({
  audioLevel = 0,
}: PlasmaCoreProps) {
  const material =
    useMemo(() => {
      return new THREE.ShaderMaterial({
        vertexShader:
          CORE_VERTEX_SHADER,

        fragmentShader:
          CORE_FRAGMENT_SHADER,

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
    }, []);

  useFrame((state) => {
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
          1,
        ),
        0.08,
      );
  });

  return (
    <mesh
      position={[
        0,
        0,
        0.020,
      ]}
      renderOrder={20}
    >
      <planeGeometry
        args={[
          2.18,
          2.18,
          1,
          1,
        ]}
      />

      <primitive
        object={material}
        attach="material"
      />
    </mesh>
  );
}