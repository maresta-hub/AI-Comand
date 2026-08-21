export const LINE_VERTEX = /* glsl */ `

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

export const LINE_FRAGMENT = /* glsl */ `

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
    float halo =
      pow(
        0.5 +
        0.5 *
        sin(
          vProgress * 8.0 -
          uTime * 0.42
        ),
        2.2
      );

    float intensity =
      0.60 +
      secondary * 0.16 +
      moving * (
        0.42 +
        uGlow * 0.34
      ) +
      halo * (
        0.18 +
        uGlow * 0.16
      ) +
      vFlicker * 0.030 +
      hotspot * (
        0.48 +
        uGlow * 0.42 +
        uAudio * 0.24
      ) +
      flowBand * (
        0.30 +
        uGlow * 0.16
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
          0.58
        )
      );
  }

`;

export const LIGHTNING_VERTEX = /* glsl */ `

  uniform float uTime;
  uniform float uAudio;

  attribute float aProgress;
  attribute float aSeed;

  varying float vProgress;
  varying float vSeed;

  void main() {
    vProgress =
      aProgress;

    vSeed =
      aSeed;

    vec3 p =
      position;

    float pulse =
      sin(
        aProgress * 34.0 -
        uTime * 7.2 +
        aSeed * 9.0
      );

    p.z +=
      pulse *
      (
        0.012 +
        uAudio * 0.025
      );

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        p,
        1.0
      );
  }

`;

export const LIGHTNING_FRAGMENT = /* glsl */ `

  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform float uTime;
  uniform float uAudio;
  uniform float uSpeaking;
  uniform float uIntensity;

  varying float vProgress;
  varying float vSeed;

  void main() {
    float flash =
      pow(
        0.5 +
        0.5 *
        sin(
          vProgress * 86.0 -
          uTime * 9.0 +
          vSeed * 17.0
        ),
        7.0
      );

    float traveling =
      exp(
        -(
          fract(
            vProgress -
            uTime * 0.34
          ) - 0.5
        ) *
        (
          fract(
            vProgress -
            uTime * 0.34
          ) - 0.5
        ) /
        0.040
      );

    float resonance =
      1.0 +
      uAudio * 0.75 +
      uSpeaking * 0.45;

    float energy =
      (
        0.42 +
        flash * 0.52 +
        traveling * 0.72
      ) *
      resonance *
      uIntensity;

    vec3 color =
      mix(
        uColor,
        uHot,
        clamp(
          0.22 +
          flash * 0.40 +
          traveling * 0.30,
          0.0,
          0.78
        )
      );

    gl_FragColor =
      vec4(
        color,
        energy
      );
  }

`;

export const LIGHTNING_PARTICLE_VERTEX = /* glsl */ `

  uniform float uTime;
  uniform float uAudio;

  attribute float aSeed;
  attribute float aPhase;

  varying float vSeed;

  void main() {
    vSeed =
      aSeed;

    vec3 p =
      position;

    float drift =
      sin(
        uTime * 2.0 +
        aPhase * 8.0 +
        aSeed * 11.0
      );

    p.z +=
      drift *
      (
        0.025 +
        uAudio * 0.025
      );

    vec4 mvPosition =
      modelViewMatrix *
      vec4(
        p,
        1.0
      );

    float size =
      (
        2.0 +
        5.0 *
        (
          0.5 +
          0.5 *
          sin(
            uTime * 5.0 +
            aSeed * 17.0
          )
        )
      ) *
      (
        1.0 +
        uAudio * 0.7
      );

    gl_PointSize =
      size *
      (
        1.0 /
        max(
          1.0,
          -mvPosition.z
        )
      );

    gl_Position =
      projectionMatrix *
      mvPosition;
  }

`;

export const LIGHTNING_PARTICLE_FRAGMENT = /* glsl */ `

  uniform vec3 uColor;
  uniform float uTime;
  uniform float uAudio;
  uniform float uSpeaking;

  varying float vSeed;

  void main() {
    vec2 uv =
      gl_PointCoord -
      0.5;

    float d =
      length(
        uv
      );

    if (
      d > 0.5
    ) {
      discard;
    }

    float core =
      smoothstep(
        0.18,
        0.0,
        d
      );

    float halo =
      smoothstep(
        0.5,
        0.0,
        d
      );

    float pulse =
      0.65 +
      0.35 *
      sin(
        uTime * 7.0 +
        vSeed * 21.0
      );

    float alpha =
      (
        core * 1.25 +
        halo * 0.42
      ) *
      (
        0.65 +
        uAudio * 0.55 +
        uSpeaking * 0.35
      ) *
      pulse;

    gl_FragColor =
      vec4(
        uColor,
        alpha
      );
  }

`;
