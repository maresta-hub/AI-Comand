"use client";

import {
  useEffect,
  useMemo,
} from "react";

import { useFrame } from "@react-three/fiber";

import * as THREE from "three";

interface PlasmaNeuralCoreProps {
  audioLevel?: number;
}

/* =========================================================
   V8.0L
   ---------------------------------------------------------
   FOUR COMPACT RING GROUPS
   ---------------------------------------------------------
   - exactly 4 circular groups
   - 5 thin rings per group (odd count = real center ring)
   - center ring is brightest
   - adjacent two fade gradually
   - outer two remain visible but increasingly transparent
   - tiny plasma sheath around the center ring only
   - dark/cool living core underneath
========================================================= */

const GROUPS = [
  {
    center: 0.125,
    spacing: 0.0070,
    color: "#36e8ff",
    glow: 1.00,
    speed: 0.50,
  },
  {
    center: 0.325,
    spacing: 0.0080,
    color: "#4b9cff",
    glow: 0.82,
    speed: -0.36,
  },
  {
    center: 0.610,
    spacing: 0.0090,
    color: "#7569ff",
    glow: 0.64,
    speed: 0.25,
  },
  {
    center: 0.945,
    spacing: 0.0100,
    color: "#b154ff",
    glow: 0.46,
    speed: -0.18,
  },
];

const RINGS_PER_GROUP = 9;
const POINTS_PER_RING = 256;

const FOUNDATION_RING_COUNT = 96;
const FOUNDATION_START = 0.17;
const FOUNDATION_END = 1.34;
const FOUNDATION_POINTS = 220;



interface FoundationRing {
  radius: number;
  phase: number;
  opacity: number;
  line: THREE.LineLoop;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
}

interface HeroGlow {
  groupIndex: number;
  strength: number;
  phase: number;
  line: THREE.LineLoop;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
}

interface RingLayer {
  groupIndex: number;
  localIndex: number;
  radius: number;
  groupGlow: number;
  ringWeight: number;
  phase: number;
  line: THREE.LineLoop;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
}

const RING_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uBreath;

  void main() {
    vec3 transformed =
      position;

    float breathe =
      1.0 +
      sin(
        uTime * 0.78
      ) *
      uBreath +
      uAudio *
      uBreath *
      0.55;

    transformed.xy *=
      breathe;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const RING_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uWhite;
  uniform float uTime;
  uniform float uAudio;
  uniform float uBaseOpacity;
  uniform float uRingWeight;
  uniform float uGroupGlow;
  uniform float uPhase;
  uniform float uGroupIndex;

  void main() {
    /*
     * Gentle moving lightning along each center-weighted ring.
     * This is a highlight on the ring, not a separate light source.
     */
    float angularWave =
      0.5 +
      0.5 *
      sin(
        uTime *
        (
          0.70 +
          uGroupIndex * 0.07
        ) +
        uPhase
      );

    float localFlash =
      pow(
        angularWave,
        4.2
      );

    float slowBreath =
      0.88 +
      0.12 *
      sin(
        uTime * 1.45 +
        uPhase
      );

    /*
     * The ring's base intensity follows the smooth
     * center-out gradient.
     */
    float energy =
      uBaseOpacity *
      (
        0.88 +
        0.12 * slowBreath
      );

    energy +=
      uBaseOpacity *
      uRingWeight *
      (
        0.30 +
        localFlash * 0.72
      );

    energy *=
      1.0 +
      uAudio *
      (
        0.10 +
        uGroupGlow * 0.20
      );

    float alpha =
      clamp(
        energy,
        0.0,
        0.78
      );

    float whiteMix =
      clamp(
        uRingWeight *
        (
          0.30 +
          localFlash * 0.68
        ) *
        (
          0.72 +
          uGroupGlow * 0.32
        ),
        0.0,
        1.0
      );

    vec3 color =
      mix(
        uColor,
        uWhite,
        whiteMix
      );

    gl_FragColor =
      vec4(
        color,
        alpha
      );
  }
`;

const HERO_GLOW_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  void main() {
    vec3 transformed =
      position;

    float breathe =
      1.0 +
      sin(uTime * 0.78) * 0.008 +
      uAudio * 0.008;

    transformed.xy *= breathe;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const HERO_GLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uAudio;
  uniform float uStrength;
  uniform float uPhase;

  void main() {
    float pulse =
      0.86 +
      0.14 *
      sin(
        uTime * 1.35 +
        uPhase
      );

    float shimmer =
      0.90 +
      0.10 *
      sin(
        uTime * 3.0 -
        uPhase
      );

    float energy =
      uStrength *
      pulse *
      shimmer *
      (
        1.0 +
        uAudio * 0.36
      );

    vec3 highlight =
      vec3(
        0.84,
        0.98,
        1.0
      );

    vec3 color =
      mix(
        uColor,
        highlight,
        0.46
      );

    gl_FragColor =
      vec4(
        color,
        clamp(
          0.30 +
          energy * 0.35,
          0.30,
          0.75
        )
      );
  }
`;

const SHEATH_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  void main() {
    vec3 transformed =
      position;

    float breathe =
      1.0 +
      sin(
        uTime * 0.78
      ) *
      0.008 +
      uAudio *
      0.006;

    transformed.xy *=
      breathe;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;

const SHEATH_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uAudio;
  uniform float uOpacity;
  uniform float uPhase;

  void main() {
    float pulse =
      0.84 +
      0.16 *
      sin(
        uTime * 1.15 +
        uPhase
      );

    float micro =
      0.88 +
      0.12 *
      sin(
        uTime * 3.2 +
        uPhase
      );

    float alpha =
      uOpacity *
      pulse *
      micro *
      (
        1.0 +
        uAudio * 0.22
      );

    vec3 color =
      mix(
        uColor,
        vec3(
          0.78,
          0.98,
          1.0
        ),
        0.18
      );

    gl_FragColor =
      vec4(
        color,
        alpha
      );
  }
`;

function createRingGeometry(
  radius: number,
  phase: number,
) {
  const points: THREE.Vector3[] =
    [];

  for (
    let i = 0;
    i < POINTS_PER_RING;
    i++
  ) {
    const t =
      i /
      POINTS_PER_RING;

    const angle =
      t *
      Math.PI *
      2;

    const organic =
      Math.sin(
        angle * 5.0 +
        phase
      ) *
      0.00020 +
      Math.sin(
        angle * 11.0 -
        phase * 0.55
      ) *
      0.00008;

    const r =
      radius +
      organic;

    points.push(
      new THREE.Vector3(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        0,
      )
    );
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setFromPoints(
    points
  );

  return geometry;
}

function createSheathGeometry(
  radius: number,
  phase: number,
) {
  const points: THREE.Vector3[] =
    [];

  for (
    let i = 0;
    i < POINTS_PER_RING;
    i++
  ) {
    const t =
      i /
      POINTS_PER_RING;

    const angle =
      t *
      Math.PI *
      2;

    /*
     * Very small displacement.
     * It must stay inside the gap to the next ring.
     */
    const offset =
      Math.sin(
        angle * 6.0 +
        phase
      ) *
      0.00085 +
      Math.sin(
        angle * 13.0 -
        phase
      ) *
      0.00035;

    const r =
      radius +
      offset;

    points.push(
      new THREE.Vector3(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        0.001
      )
    );
  }

  const geometry =
    new THREE.BufferGeometry();

  geometry.setFromPoints(
    points
  );

  return geometry;
}

export default function PlasmaNeuralCore({
  audioLevel = 0,
}: PlasmaNeuralCoreProps) {
  const system =
    useMemo(() => {
      const rings: RingLayer[] =
        [];

      const sheaths: Array<{
        groupIndex: number;
        geometry: THREE.BufferGeometry;
        material: THREE.ShaderMaterial;
        line: THREE.LineLoop;
      }> = [];

      GROUPS.forEach(
        (
          group,
          groupIndex,
        ) => {
          /*
           * 5 rings gives us one genuine middle ring.
           */
          const totalSpan =
            (
              RINGS_PER_GROUP -
              1
            ) *
            group.spacing;

          const firstRadius =
            group.center -
            totalSpan / 2;

          for (
            let localIndex = 0;
            localIndex <
            RINGS_PER_GROUP;
            localIndex++
          ) {
            const radius =
              firstRadius +
              localIndex *
              group.spacing;

            /*
             * [0, 1, 2, 1, 0] style gradient,
             * with the center ring as the maximum.
             */
            const profile =
              [
                1.10,
                1.20,
                1.30,
                1.40,
                1.50,
                1.40,
                1.30,
                1.20,
                1.10,
              ][localIndex];

            const ringWeight =
              profile /
              1.50;

            const baseOpacity =
              (
                0.022 +
                group.glow *
                (
                  0.046 +
                  ringWeight *
                  0.040
                )
              );

            const phase =
              groupIndex *
              1.35 +
              localIndex *
              0.42;

            const geometry =
              createRingGeometry(
                radius,
                phase
              );

            const material =
              new THREE.ShaderMaterial({
                vertexShader:
                  RING_VERTEX_SHADER,

                fragmentShader:
                  RING_FRAGMENT_SHADER,

                transparent:
                  true,

                depthWrite:
                  false,

                depthTest:
                  false,

                blending:
                  THREE.AdditiveBlending,

                uniforms: {
                  uColor: {
                    value:
                      new THREE.Color(
                        group.color
                      )
                  },

                  uWhite: {
                    value:
                      new THREE.Color(
                        "#eaffff"
                      )
                  },

                  uTime: {
                    value: 0
                  },

                  uAudio: {
                    value: 0
                  },

                  uBaseOpacity: {
                    value:
                      baseOpacity
                  },

                  uRingWeight: {
                    value:
                      ringWeight
                  },

                  uGroupGlow: {
                    value:
                      group.glow
                  },

                  uPhase: {
                    value:
                      phase
                  },

                  uGroupIndex: {
                    value:
                      groupIndex
                  },

                  uBreath: {
                    value:
                      0.0025 +
                      group.glow *
                      0.002
                  }
                }
              });

            const line =
              new THREE.LineLoop(
                geometry,
                material
              );

            line.frustumCulled =
              false;

            line.renderOrder =
              42 +
              groupIndex *
              0.5 +
              localIndex *
              0.02;

            rings.push({
              groupIndex,
              localIndex,
              radius,
              groupGlow:
                group.glow,
              ringWeight,
              phase,
              line,
              geometry,
              material
            });
          }

          /*
           * Subtle plasma sheath around the center ring.
           * It is intentionally much thinner and weaker
           * than the actual ring, and stays inside the group.
           */
          const sheathGeometry =
            createSheathGeometry(
              group.center,
              groupIndex *
              1.35 +
              2
            );

          const sheathMaterial =
            new THREE.ShaderMaterial({
              vertexShader:
                SHEATH_VERTEX_SHADER,

              fragmentShader:
                SHEATH_FRAGMENT_SHADER,

              transparent:
                true,

              depthWrite:
                false,

              depthTest:
                false,

              blending:
                THREE.AdditiveBlending,

              uniforms: {
                uColor: {
                  value:
                    new THREE.Color(
                      group.color
                    )
                },

                uTime: {
                  value: 0
                },

                uAudio: {
                  value: 0
                },

                uOpacity: {
                  value:
                    0.020 +
                    group.glow *
                    0.026
                },

                uPhase: {
                  value:
                    groupIndex *
                    1.7
                }
              }
            });

          const sheath =
            new THREE.LineLoop(
              sheathGeometry,
              sheathMaterial
            );

          sheath.frustumCulled =
            false;

          sheath.renderOrder =
            50 +
            groupIndex;

          sheaths.push({
            groupIndex,
            geometry:
              sheathGeometry,
            material:
              sheathMaterial,
            line:
              sheath
          });
        }
      );


      const foundation: FoundationRing[] = [];

      for (
        let i = 0;
        i < FOUNDATION_RING_COUNT;
        i++
      ) {
        const t =
          i /
          (FOUNDATION_RING_COUNT - 1);

        const radius =
          THREE.MathUtils.lerp(
            FOUNDATION_START,
            FOUNDATION_END,
            t,
          );

        const phase =
          i * 0.17;

        const points: THREE.Vector3[] = [];

        for (
          let p = 0;
          p < FOUNDATION_POINTS;
          p++
        ) {
          const angle =
            (
              p /
              FOUNDATION_POINTS
            ) *
            Math.PI *
            2;

          const r =
            radius +
            Math.sin(
              angle * 5 +
              phase,
            ) *
              0.00010;

          points.push(
            new THREE.Vector3(
              Math.cos(angle) * r,
              Math.sin(angle) * r,
              -0.004,
            ),
          );
        }

        const geometry =
          new THREE.BufferGeometry();

        geometry.setFromPoints(
          points,
        );

        const material =
          new THREE.LineBasicMaterial({
            color:
              new THREE.Color(
                i % 4 === 0
                  ? "#2fc9ff"
                  : i % 4 === 1
                    ? "#3e91ff"
                    : i % 4 === 2
                      ? "#5d6dff"
                      : "#8254e8",
              ),

            transparent: true,

            /*
             * Quiet foundation. Enough to read the
             * 1px-like radial spacing without competing
             * with the 4 hero groups.
             */
            opacity:
              0.018 +
              Math.sin(
                t * Math.PI,
              ) *
                0.007,

            blending:
              THREE.AdditiveBlending,

            depthWrite:
              false,

            depthTest:
              false,

            toneMapped:
              false,
          });

        const line =
          new THREE.LineLoop(
            geometry,
            material,
          );

        line.frustumCulled =
          false;

        line.renderOrder =
          34 +
          i * 0.006;

        foundation.push({
          radius,
          phase,
          opacity:
            material.opacity,
          line,
          geometry,
          material,
        });
      }

      const heroGlows: HeroGlow[] = [];

      GROUPS.forEach(
        (
          group,
          groupIndex,
        ) => {
          const points: THREE.Vector3[] = [];

          for (
            let i = 0;
            i < POINTS_PER_RING;
            i++
          ) {
            const angle =
              (
                i /
                POINTS_PER_RING
              ) *
              Math.PI *
              2;

            points.push(
              new THREE.Vector3(
                Math.cos(angle) *
                  group.center,
                Math.sin(angle) *
                  group.center,
                0.003,
              ),
            );
          }

          const geometry =
            new THREE.BufferGeometry();

          geometry.setFromPoints(
            points,
          );

          const material =
            new THREE.ShaderMaterial({
              vertexShader:
                HERO_GLOW_VERTEX_SHADER,

              fragmentShader:
                HERO_GLOW_FRAGMENT_SHADER,

              transparent: true,

              depthWrite: false,

              depthTest: false,

              blending:
                THREE.AdditiveBlending,

              uniforms: {
                uColor: {
                  value:
                    new THREE.Color(
                      group.color,
                    ),
                },

                uTime: {
                  value: 0,
                },

                uAudio: {
                  value: 0,
                },

                uStrength: {
                  value:
                    0.045 +
                    group.glow *
                    0.055,
                },

                uPhase: {
                  value:
                    groupIndex *
                    1.5,
                },
              },
            });

          const line =
            new THREE.LineLoop(
              geometry,
              material,
            );

          line.frustumCulled =
            false;

          line.renderOrder =
            57 +
            groupIndex;

          heroGlows.push({
            groupIndex,
            strength:
              0.045 +
              group.glow *
              0.055,
            phase:
              groupIndex *
              1.5,
            line,
            geometry,
            material,
          });
        },
      );


      return {
        rings,
        sheaths,
        foundation,
        heroGlows
      };
    }, []);

  useFrame((state) => {
    const time =
      state.clock.getElapsedTime();

    const audio =
      THREE.MathUtils.clamp(
        audioLevel,
        0,
        1
      );

    /*
     * Shared breathing keeps the core and ring system
     * visually connected.
     */
    const sharedBreath =
      1.0 +
      Math.sin(
        time * 0.78
      ) *
      0.012 +
      audio * 0.010;

    system.rings.forEach(
      (ring) => {
        ring.line.rotation.z =
          time *
          (
            0.50 +
            ring.groupIndex *
            0.06
          ) *
          (
            ring.localIndex % 2 ===
            0
              ? 1
              : -1
          );

        ring.material.uniforms
          .uTime.value =
          time;

        ring.material.uniforms
          .uAudio.value =
          THREE.MathUtils.lerp(
            ring.material.uniforms
              .uAudio.value,
            audio,
            0.08
          );

        const localBreath =
          1.0 +
          Math.sin(
            time * 0.65 +
            ring.phase
          ) *
          0.0015;

        ring.line.scale.set(
          sharedBreath *
          localBreath,
          sharedBreath *
          localBreath,
          1
        );
      }
    );

    system.sheaths.forEach(
      (sheath) => {
        sheath.line.rotation.z =
          time *
          (
            0.58 +
            sheath.groupIndex *
            0.05
          );

        sheath.material.uniforms
          .uTime.value =
          time;

        sheath.material.uniforms
          .uAudio.value =
          THREE.MathUtils.lerp(
            sheath.material.uniforms
              .uAudio.value,
            audio,
            0.08
          );

        sheath.line.scale.set(
          sharedBreath,
          sharedBreath,
          1
        );
      }
    );

    system.foundation.forEach(
      (ring) => {
        ring.line.rotation.z =
          time *
          (
            ring.radius > 0.72
              ? 0.004
              : 0.007
          );

        ring.line.scale.set(
          sharedBreath,
          sharedBreath,
          1,
        );

        ring.material.opacity =
          ring.opacity *
          (
            0.94 +
            audio * 0.10
          );
      }
    );


    system.heroGlows.forEach(
      (glow) => {
        glow.material.uniforms
          .uTime.value =
          time;

        glow.material.uniforms
          .uAudio.value =
          THREE.MathUtils.lerp(
            glow.material.uniforms
              .uAudio.value,
            audio,
            0.08,
          );

        glow.material.uniforms
          .uStrength.value =
          glow.strength *
          (
            0.90 +
            0.10 *
            Math.sin(
              time * 1.15 +
              glow.phase,
            )
          );

        glow.line.scale.set(
          sharedBreath * 1.012,
          sharedBreath * 1.012,
          1,
        );

        glow.line.rotation.z =
          time *
          (
            glow.groupIndex % 2 === 0
              ? 0.024
              : -0.020
          );
      }
    );




  });

  useEffect(() => {
    return () => {
      system.rings.forEach(
        ({
          geometry,
          material
        }) => {
          geometry.dispose();
          material.dispose();
        }
      );

      system.sheaths.forEach(
        ({
          geometry,
          material
        }) => {
          geometry.dispose();
          material.dispose();
        }
      );

      system.foundation.forEach(
        ({
          geometry,
          material
        }) => {
          geometry.dispose();
          material.dispose();
        }
      );

      system.heroGlows.forEach(
        ({
          geometry,
          material
        }) => {
          geometry.dispose();
          material.dispose();
        }
      );



    };
  }, [
    system
  ]);

  return (
    <group
      position={[0, 0, 0.04]}
      rotation={[-0.176709, 0, 0]}
      renderOrder={42}
    >
      {system.foundation.map(
        ({
          line
        }, index) => (
          <primitive
            key={
              `foundation-ring-${index}`
            }
            object={
              line
            }
          />
        )
      )}

      {system.rings.map(
        ({
          line
        }, index) => (
          <primitive
            key={
              `core-ring-${index}`
            }
            object={
              line
            }
          />
        )
      )}

      {system.heroGlows.map(
        ({
          line
        }, index) => (
          <primitive
            key={
              `hero-glow-${index}`
            }
            object={
              line
            }
          />
        )
      )}

      {system.sheaths.map(
        ({
          line
        }, index) => (
          <primitive
            key={
              `core-sheath-${index}`
            }
            object={
              line
            }
          />
        )
      )}

      {/*
       * Living dark-blue core with cyan/violet edge.
       * No static black disk.
       */}
      <mesh
        name="plasma-neural-core-gradient"
        position={[
          0,
          0,
          0.068
        ]}
        renderOrder={70}
      >
        <circleGeometry
          args={[
            0.105,
            96
          ]}
        />

        <shaderMaterial
          vertexShader={`
            uniform float uTime;
            uniform float uAudio;
            varying vec2 vUv;

            void main() {
              vUv = uv;

              vec3 transformed =
                position;

              float breathe =
                1.0 +
                sin(uTime * 0.78) *
                0.012 +
                uAudio *
                0.010;

              transformed.xy *=
                breathe;

              gl_Position =
                projectionMatrix *
                modelViewMatrix *
                vec4(
                  transformed,
                  1.0
                );
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uAudio;
            varying vec2 vUv;

            void main() {
              vec2 p =
                (vUv - 0.5) * 2.0;

              float r =
                length(p);

              float edge =
                exp(
                  -pow(
                    (r - 0.72) /
                    0.16,
                    2.0
                  )
                );

              float outer =
                exp(
                  -pow(
                    (r - 0.91) /
                    0.10,
                    2.0
                  )
                );

              float sweep =
                0.5 +
                0.5 *
                sin(
                  atan(
                    p.y,
                    p.x
                  ) * 3.0 -
                  uTime * 1.2
                );

              vec3 deepBlue =
                vec3(
                  0.004,
                  0.012,
                  0.050
                );

              vec3 blue =
                vec3(
                  0.006,
                  0.07,
                  0.25
                );

              vec3 cyan =
                vec3(
                  0.01,
                  0.43,
                  0.72
                );

              vec3 violet =
                vec3(
                  0.24,
                  0.035,
                  0.60
                );

              vec3 color =
                mix(
                  deepBlue,
                  blue,
                  0.84
                );

              color =
                mix(
                  color,
                  cyan,
                  edge *
                  (
                    0.82 +
                    sweep * 0.18
                  )
                );

              color +=
                violet *
                outer *
                0.48;

              color +=
                cyan *
                uAudio *
                0.06;

              gl_FragColor =
                vec4(
                  color,
                  0.90 +
                  uAudio *
                  0.08
                );
            }
          `}
          transparent
          depthWrite={false}
          depthTest={false}
          blending={
            THREE.NormalBlending
          }
          uniforms={{
            uTime: {
              value: 0
            },
            uAudio: {
              value: 0
            }
          }}
        />
      </mesh>
    </group>
  );
}