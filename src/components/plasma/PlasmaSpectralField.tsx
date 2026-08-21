"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo } from "react";

interface PlasmaSpectralFieldProps {
  audioLevel?: number;
}

/* =========================================================
   V7.4B
   ---------------------------------------------------------
   SPECTRAL ACCENT ONLY
   - no projected light shafts
   - no generic spotlight / lens-light look
   - color accents stay on plasma/core regions
   - cyan -> electric blue -> violet
   - localized moving highlights
   - low opacity
========================================================= */

const SPECTRAL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 transformed =
      position;

    transformed.z +=
      sin(
        uTime * 0.60
      ) * 0.002 +
      uAudio * 0.004;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const SPECTRAL_FRAGMENT_SHADER = /* glsl */ `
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

  float ring(
    float r,
    float radius,
    float width
  ) {
    float d =
      abs(
        r - radius
      );

    return
      1.0 -
      smoothstep(
        width,
        width + 0.018,
        d
      );
  }

  void main() {
    vec2 p =
      (vUv - 0.5) * 2.0;

    float r =
      length(p);

    float angle =
      atan(
        p.y,
        p.x
      );

    /*
     * Only spectral accents around the actual
     * energy structure. No large light beams.
     */
    float coreRing =
      ring(
        r,
        0.31,
        0.020
      );

    float innerRing =
      ring(
        r,
        0.46,
        0.028
      );

    float outerRing =
      ring(
        r,
        0.68,
        0.030
      );

    float coreEnvelope =
      exp(
        -pow(
          (r - 0.43) / 0.35,
          2.0
        )
      );

    /*
     * Moving color hotspots remain localized
     * to the rings instead of projecting outward.
     */
    float cyanHot =
      hotspot(
        angle,
        uTime * 0.46,
        0.16
      );

    float blueHot =
      hotspot(
        angle,
        -uTime * 0.32 + 2.0,
        0.13
      );

    float violetHot =
      hotspot(
        angle,
        uTime * 0.22 + 4.3,
        0.11
      );

    float whiteHot =
      hotspot(
        angle,
        -uTime * 0.56 + 0.8,
        0.055
      );

    float spectral =
      coreRing * 0.45 +
      innerRing * 0.62 +
      outerRing * 0.34 +
      coreEnvelope * 0.05;

    spectral *=
      0.84 +
      uAudio * 0.28;

    vec3 blue =
      vec3(
        0.0,
        0.10,
        0.58
      );

    vec3 cyan =
      vec3(
        0.0,
        0.56,
        0.95
      );

    vec3 electric =
      vec3(
        0.16,
        0.78,
        1.0
      );

    vec3 violet =
      vec3(
        0.34,
        0.06,
        0.88
      );

    vec3 white =
      vec3(
        0.84,
        0.98,
        1.0
      );

    vec3 color =
      blue *
      spectral;

    color +=
      cyan *
      (
        cyanHot *
        innerRing *
        1.15
      );

    color +=
      electric *
      (
        blueHot *
        outerRing *
        0.82
      );

    color +=
      violet *
      (
        violetHot *
        outerRing *
        1.00
      );

    color +=
      white *
      (
        whiteHot *
        (
          coreRing +
          innerRing
        ) *
        1.20
      );

    /*
     * Keep this layer subtle.
     */
    float alpha =
      spectral *
      0.18;

    alpha +=
      cyanHot *
      innerRing *
      0.08;

    alpha +=
      blueHot *
      outerRing *
      0.055;

    alpha +=
      violetHot *
      outerRing *
      0.06;

    alpha +=
      whiteHot *
      coreRing *
      0.07;

    alpha *=
      0.86 +
      uAudio * 0.18;

    /*
     * No full-plane illumination.
     * Outside the energy bands, discard.
     */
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

export default function PlasmaSpectralField({
  audioLevel = 0,
}: PlasmaSpectralFieldProps) {
  const layers =
    useMemo(() => {
      const configs = [
        {
          scale: 1.0,
          z: -0.024,
        },
        {
          scale: 1.12,
          z: -0.035,
        },
      ];

      return configs.map(
        ({
          scale,
          z,
        }) => {
          const geometry =
            new THREE.PlaneGeometry(
              2.55 * scale,
              2.55 * scale,
              1,
              1,
            );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                SPECTRAL_VERTEX_SHADER,

              fragmentShader:
                SPECTRAL_FRAGMENT_SHADER,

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
    <group
      renderOrder={-5}
    >
      {layers.map(
        ({
          mesh,
        }, index) => (
          <primitive
            key={
              `spectral-field-${index}`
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