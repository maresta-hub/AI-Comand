

/* =========================================================
    FRAGMENT SHADER
========================================================= */

const plasmaFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;
  uniform float uInnerCapture;
  uniform float uDepthRole;

  varying vec2 vUv;
  varying float vCenter;
  varying float vEnergy;
  varying float vDepth;
  varying float vInnerCapture;
  varying float vDepthRole;
  varying vec3 vLocalPosition;

  float hash(vec2 p) {
    return fract(
      sin(
        dot(
          p,
          vec2(
            127.1,
            311.7
          )
        )
      ) *
      43758.5453123
    );
  }

  float noise(vec2 p) {
    vec2 i =
      floor(p);

    vec2 f =
      fract(p);

    f =
      f *
      f *
      (
        3.0 -
        2.0 *
        f
      );

    float a =
      hash(i);

    float b =
      hash(
        i +
        vec2(
          1.0,
          0.0
        )
      );

    float c =
      hash(
        i +
        vec2(
          0.0,
          1.0
        )
      );

    float d =
      hash(
        i +
        vec2(
          1.0,
          1.0
        )
      );

    return mix(
      mix(
        a,
        b,
        f.x
      ),
      mix(
        c,
        d,
        f.x
      ),
      f.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;

    for (
      int i = 0;
      i < 4;
      i++
    ) {
      value +=
        noise(p) *
        amplitude;

      p *= 2.0;

      amplitude *= 0.5;
    }

    return value;
  }

  void main() {
    /*
     * Ribbon shape.
     */
    float ribbonY =
      abs(
        vUv.y -
        0.5
      ) *
      2.0;

    float ribbonMask =
      1.0 -
      smoothstep(
        0.32,
        1.0,
        ribbonY
      );

    /*
     * Inner ribbons have
     * a tighter profile.
     */
    float innerMask =
      1.0 -
      smoothstep(
        0.18,
        0.75,
        ribbonY
      );

    /*
     * Organic texture.
     */
    float largeNoise =
      fbm(
        vec2(
          vUv.x * 4.0 -
          uTime * 0.16 +
          uSeed,
          vUv.y * 3.0
        )
      );

    float fineNoise =
      fbm(
        vec2(
          vUv.x * 13.0 -
          uTime * 0.38,
          vUv.y * 9.0
        )
      );

    /*
     * Base V4 density.
     */
    float density =
      ribbonMask *
      (
        0.15 +
        largeNoise * 0.30 +
        fineNoise * 0.14
      );

    /*
     * Core concentration.
     */
    density *=
      0.48 +
      vEnergy *
      (
        0.72 +
        uAudio * 0.24
      );

    /*
     * Inner capture density boost.
     */
    density +=
      innerMask *
      vCenter *
      uInnerCapture *
      (
        0.09 +
        uAudio * 0.035
      );

    /*
     * =======================================================
     * MAIN FILAMENT
     * =======================================================
     */

    float filamentA =
      1.0 -
      smoothstep(
        0.0,
        0.045,
        abs(
          vUv.y -
          (
            0.5 +
            sin(
              vUv.x * 12.0 -
              uTime * 1.55 +
              uSeed
            ) *
            (
              0.050 +
              uInnerCapture *
              0.025
            ) *
            vCenter
          )
        )
      );

    /*
     * Inner filament.
     *
     * Much tighter around the
     * capture path.
     */
    float innerFilament =
      1.0 -
      smoothstep(
        0.0,
        0.028,
        abs(
          vUv.y -
          (
            0.5 +
            sin(
              vUv.x * 18.0 -
              uTime * 1.8 +
              uSeed * 1.3
            ) *
            0.038 *
            vCenter
          )
        )
      );

    float filamentB =
      1.0 -
      smoothstep(
        0.0,
        0.032,
        abs(
          vUv.y -
          (
            0.5 +
            sin(
              vUv.x * 19.0 +
              uTime * 1.15 +
              uSeed * 1.8
            ) *
            0.028 *
            vCenter
          )
        )
      );

    filamentA *=
      ribbonMask *
      vCenter;

    filamentB *=
      ribbonMask *
      vCenter;

    innerFilament *=
      innerMask *
      vCenter *
      uInnerCapture;

    density +=
      filamentA *
      (
        0.20 +
        uAudio * 0.07
      );

    density +=
      filamentB *
      0.075;

    density +=
      innerFilament *
      (
        0.25 +
        uAudio * 0.09
      );

    /*
     * =======================================================
     * PARTICLE-LIKE TEXTURE
     * =======================================================
     */

    vec2 particleUv =
      vec2(
        vUv.x * 52.0,
        vUv.y * 22.0 -
        uTime * 0.35
      );

    vec2 particleCell =
      fract(
        particleUv
      ) -
      0.5;

    float particleDistance =
      length(
        particleCell
      );

    float particleRandom =
      hash(
        floor(
          particleUv
        )
      );

    float particleDot =
      1.0 -
      smoothstep(
        0.045,
        0.16,
        particleDistance
      );

    particleDot *=
      smoothstep(
        0.60,
        0.86,
        particleRandom
      );

    particleDot *=
      ribbonMask *
      vCenter;

    /*
     * Inner layer gets denser
     * point texture.
     */
    particleDot +=
      (
        1.0 -
        smoothstep(
          0.04,
          0.12,
          particleDistance
        )
      ) *
      uInnerCapture *
      innerMask *
      vCenter *
      0.35;

    density +=
      particleDot *
      0.085;

    /*
     * Depth lighting.
     */
    /*
     * V5.2 depth contrast.
     * Front segments remain crisper while rear segments
     * soften slightly. Geometry still determines the
     * actual front/back crossing.
     */
    float crossingContrast =
      smoothstep(
        -0.18,
        0.18,
        vDepth
      );

    density *=
      1.0 +
      (
        crossingContrast -
        0.5
      ) *
      0.14;

    density *=
      1.0 +
      clamp(
        vDepth * 0.75,
        -0.10,
        0.10
      );

    /*
     * =======================================================
     * CORE OCCLUSION
     * =======================================================
     *
     * The flow keep-out radius and the visible core radius
     * are deliberately different. The core itself is treated
     * as a soft sphere for visibility, while plasma remains in
     * front or behind it according to local Z.
     *
     * +Z is the camera-facing direction in the current scene.
     */
    const float CORE_VISUAL_RADIUS = 0.30;
    const float CORE_OCCLUSION_FEATHER = 0.055;

    float radialXY =
      length(
        vLocalPosition.xy
      );

    float sphereR2 =
      CORE_VISUAL_RADIUS *
      CORE_VISUAL_RADIUS;

    float insideSphereProjection =
      step(
        radialXY,
        CORE_VISUAL_RADIUS +
        CORE_OCCLUSION_FEATHER
      );

    float surfaceZ =
      sqrt(
        max(
          sphereR2 -
          min(
            radialXY * radialXY,
            sphereR2
          ),
          0.0
        )
      );

    float frontVisibility =
      smoothstep(
        surfaceZ -
        CORE_OCCLUSION_FEATHER,
        surfaceZ +
        CORE_OCCLUSION_FEATHER,
        vLocalPosition.z
      );

    float edgeOutside =
      smoothstep(
        CORE_VISUAL_RADIUS -
        CORE_OCCLUSION_FEATHER,
        CORE_VISUAL_RADIUS +
        CORE_OCCLUSION_FEATHER,
        radialXY
      );

    float coreVisibility =
      mix(
        frontVisibility,
        1.0,
        edgeOutside
      );

    coreVisibility =
      mix(
        1.0,
        coreVisibility,
        insideSphereProjection
      );

    /* Keep a tiny rear glow instead of a hard cut. */
    float rearGlow =
      0.035 *
      insideSphereProjection *
      (
        1.0 -
        frontVisibility
      );

    density *=
      coreVisibility;

    density +=
      rearGlow *
      vCenter;

    /*
     * Depth-dependent density.
     * Back layers are softer; front layers carry more
     * luminous structure. This makes the Z stack readable
     * even without Bloom.
     */
    float frontAmount =
      smoothstep(
        0.0,
        1.0,
        uDepthRole
      );

    float backAmount =
      smoothstep(
        0.0,
        1.0,
        -uDepthRole
      );

    density *=
      1.0 +
      frontAmount * 0.18 -
      backAmount * 0.22;

    /*
     * Colors.
     */
    vec3 deepBlue =
      vec3(
        0.0,
        0.012,
        0.055
      );

    vec3 blue =
      vec3(
        0.0,
        0.16,
        0.58
      );

    vec3 cyan =
      vec3(
        0.0,
        0.66,
        1.0
      );

    vec3 violet =
      vec3(
        0.28,
        0.10,
        0.66
      );

    vec3 white =
      vec3(
        0.72,
        0.96,
        1.0
      );

    float energy =
      clamp(
        density,
        0.0,
        1.0
      );

    vec3 color =
      mix(
        deepBlue,
        blue,
        energy * 0.75
      );

    color =
      mix(
        color,
        cyan,
        energy * 0.70
      );

    /*
     * Inner capture gets more
     * blue-white energy, not just opacity.
     */
    color =
      mix(
        color,
        white,
        uInnerCapture *
        vCenter *
        0.24
      );

    color =
      mix(
        color,
        violet,
        clamp(
          abs(vDepth) *
          1.3,
          0.0,
          0.16
        )
      );

    /*
     * Front layers get a subtle icy highlight.
     * Back layers remain cooler and dimmer.
     */
    color +=
      white *
      frontAmount *
      vCenter *
      0.10;

    color *=
      1.0 -
      backAmount *
      0.08;

    /*
     * Standard filament.
     */
    color +=
      white *
      filamentA *
      0.42;

    color +=
      cyan *
      filamentB *
      0.14;

    /*
     * Inner capture filament.
     */
    color +=
      white *
      innerFilament *
      0.38;

    /*
     * Particle highlights.
     */
    color +=
      white *
      particleDot *
      0.18;

    /*
     * Alpha.
     */
    float alpha =
      density *
      (
        0.29 +
        uInnerCapture *
        0.055
      );

    alpha =
      clamp(
        alpha,
        0.0,
        0.52
      );

    if (
      alpha <
      0.005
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
export default plasmaFragmentShader;