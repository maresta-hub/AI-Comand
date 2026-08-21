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



export const LIGHTNING_GAP_VERTEX = /* glsl */ `

  uniform float uTime;
  uniform float uAudio;
  uniform float uSpeaking;

  attribute float aProgress;
  attribute float aSide;

  varying float vProgress;
  varying float vSide;

  void main() {
    vProgress = aProgress;
    vSide = aSide;

    vec3 p = position;

    float drift =
      sin(
        aProgress * 12.0 -
        uTime * 1.7
      ) *
      (
        0.006 +
        uAudio * 0.014 +
        uSpeaking * 0.008
      );

    p.z += drift;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        p,
        1.0
      );
  }

`;


export const LIGHTNING_GAP_FRAGMENT = /* glsl */ `

  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform float uTime;
  uniform float uAudio;
  uniform float uSpeaking;
  uniform float uIntensity;

  varying float vProgress;
  varying float vSide;

  void main() {
    /*
     * Energy lives in the gap. The strand edges stay comparatively quiet.
     */
    float center =
      1.0 -
      abs(vSide);

    float traveling =
      exp(
        -pow(
          fract(
            vProgress -
            uTime * 0.22
          ) - 0.5,
          2.0
        ) /
        0.035
      );

    float pulse =
      0.72 +
      0.18 *
      sin(
        vProgress * 26.0 -
        uTime * 4.2
      );

    float resonance =
      1.0 +
      uAudio * 0.72 +
      uSpeaking * 0.34;

    float energy =
      (
        0.18 +
        center * 0.40 +
        traveling * 0.44 +
        pulse * 0.12
      ) *
      resonance *
      uIntensity;

    vec3 color =
      mix(
        uColor,
        uHot,
        clamp(
          0.18 +
          center * 0.28 +
          traveling * 0.24,
          0.0,
          0.66
        )
      );

    gl_FragColor =
      vec4(
        color,
        energy * 0.40
      );
  }

`;