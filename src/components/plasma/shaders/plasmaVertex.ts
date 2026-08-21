

/* =========================================================
   VERTEX SHADER
========================================================= */

const plasmaVertexShader = /* glsl */ `
  const float CORE_RADIUS = 0.48;

  uniform float uTime;
  uniform float uAudio;
  uniform float uSeed;
  uniform float uBranch;
  uniform float uRadius;
  uniform float uLayer;
  uniform float uInnerCapture;
  uniform float uDepthBand;
  uniform float uDepthRole;
  uniform float uCrossStrength;
  uniform float uCrossPhase;

  varying vec2 vUv;
  varying float vCenter;
  varying float vEnergy;
  varying float vDepth;
  varying float vInnerCapture;
  varying float vDepthRole;
  varying vec3 vLocalPosition;

  float hash(float n) {
    return fract(
      sin(n) *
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
      hash(
        dot(
          i,
          vec2(
            127.1,
            311.7
          )
        )
      );

    float b =
      hash(
        dot(
          i +
          vec2(
            1.0,
            0.0
          ),
          vec2(
            127.1,
            311.7
          )
        )
      );

    float c =
      hash(
        dot(
          i +
          vec2(
            0.0,
            1.0
          ),
          vec2(
            127.1,
            311.7
          )
        )
      );

    float d =
      hash(
        dot(
          i +
          vec2(
            1.0,
            1.0
          ),
          vec2(
            127.1,
            311.7
          )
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
    vUv =
      uv;

    vInnerCapture =
      uInnerCapture;
    vDepthRole =
      uDepthRole;

    float x =
      position.x;

    /*
     * Core influence.
     */
    float center =
      exp(
        -pow(
          abs(x) / 1.55,
          2.0
        )
      );

    /*
     * Inner capture zone.
     */
    float inner =
      exp(
        -pow(
          x / 0.72,
          2.0
        )
      );

    /*
     * Broad outer influence.
     */
    float outer =
      exp(
        -pow(
          x / 1.75,
          2.0
        )
      );

    vCenter =
      center;

    /*
     * Organic variation.
     */
    float organic =
      fbm(
        vec2(
          x * 0.72 +
          uSeed,
          uTime * 0.22
        )
      );

    /*
     * =======================================================
     * THICKNESS
     * =======================================================
     *
     * Inner capture ribbons are thinner but denser.
     */
    float baseThickness =
      0.022 +
      center *
      (
        0.095 +
        uAudio * 0.035
      );

    float thickness =
      mix(
        baseThickness,
        baseThickness * 0.72,
        uInnerCapture
      );

    float ribbon =
      (
        vUv.y -
        0.5
      ) *
      2.0;

    /*
     * =======================================================
     * CAPTURE ARC
     * =======================================================
     */

    float captureStrength =
      1.0 +
      uInnerCapture *
      0.35;

    float orbitalArc =
      uBranch *
      uRadius *
      (
        inner *
        captureStrength +
        outer *
        0.32
      );

    /*
     * Inner layers get a slightly
     * sharper bend.
     */
    float captureCurl =
      uBranch *
      uInnerCapture *
      inner *
      sin(
        x * 3.8 -
        uTime * 0.72 +
        uSeed
      ) *
      0.025;

    /*
     * Organic motion.
     */
    float flow =
      sin(
        x * 2.8 -
        uTime * 0.85 +
        uSeed
      ) *
      inner *
      (
        0.026 +
        uInnerCapture *
        0.012
      );

    float fineFlow =
      sin(
        x * 7.2 +
        uTime * 0.55 +
        uSeed * 1.7
      ) *
      inner *
      (
        0.009 +
        uInnerCapture *
        0.006
      );

    float audioLift =
      uBranch *
      inner *
      uAudio *
      (
        0.045 +
        uInnerCapture *
        0.018
      );

    /*
     * Preserve the original horizontal wave.
     */
    float horizontalWave =
      sin(
        x * 2.15 -
        uTime * 0.92 +
        uSeed
      ) *
      center *
      0.045;

    /*
     * Layer motion.
     */
    float layerFlow =
      uLayer *
      sin(
        x * 4.0 +
        uTime * 0.45 +
        uSeed
      ) *
      center *
      0.012;

    /*
     * Final centerline.
     */
    float centerLine =
      orbitalArc +
      captureCurl +
      flow +
      fineFlow +
      audioLift +
      horizontalWave +
      layerFlow +
      (
        organic -
        0.5
      ) *
      center *
      0.020;

    float y =
      centerLine +
      ribbon *
      thickness;

    /*
     * =======================================================
     * DEPTH
     * =======================================================
     */

    float depthWave =
      sin(
        x * 1.8 -
        uTime * 0.72 +
        uSeed
      );

    float depthFine =
      sin(
        x * 4.6 +
        uTime * 0.52 +
        uSeed * 1.4
      );

    float outerDepth =
      uBranch *
      outer *
      (
        0.045 +
        uInnerCapture *
        0.010
      );

    float innerDepth =
      uBranch *
      inner *
      (
        0.075 +
        uInnerCapture *
        0.065
      );

    float layerDepth =
      uLayer *
      (
        0.035 +
        center * 0.055
      );

    float organicDepth =
      depthWave *
      center *
      0.020 +
      depthFine *
      center *
      0.008;

    /*
     * Inner capture gets stronger
     * front/back separation.
     */
    float captureDepth =
      uBranch *
      uInnerCapture *
      inner *
      0.040;

    float z =
      outerDepth +
      innerDepth +
      layerDepth +
      organicDepth +
      captureDepth;

    /*
     * Explicit 3D depth stack.
     *
     * uDepthBand is no longer a tiny offset.
     * It creates a visible front/back volume around
     * the core while the original flow remains intact.
     */
    float depthEnvelope =
      0.155 +
      inner * 0.120 +
      center * 0.055;

    z +=
      uDepthBand *
      depthEnvelope;

    /*
     * Near the core, front layers move slightly toward
     * the viewer and back layers move slightly away.
     * This creates a toroidal/parallax impression rather
     * than five flat sheets.
     */
    float depthBulge =
      uDepthBand *
      inner *
      0.115;

    z +=
      depthBulge;

    /*
     * Small rotational twist by depth role.
     */
    z +=
      uDepthRole *
      inner *
      0.035;

    /*
     * =======================================================
     * V5.2 FRONT / BACK CROSSING
     * =======================================================
     *
     * Inner streams now cross the camera-facing plane
     * around the core:
     *
     * left  -> back
     * core  -> transition
     * right -> front
     *
     * The paired inner ribbon receives the opposite phase,
     * producing the counter-crossing path.
     */
    float crossEnvelope =
      exp(
        -pow(
          x / 1.12,
          2.0
        )
      );

    float crossWave =
      sin(
        x * 1.85 +
        uCrossPhase
      );

    float crossDepth =
      crossWave *
      crossEnvelope *
      uCrossStrength *
      (
        0.55 +
        inner * 0.95
      );

    /*
     * Keep the crossing concentrated near the core.
     */
    crossDepth *=
      0.32 +
      center * 0.68;

    z +=
      crossDepth;

    /*
     * Tiny vertical response makes the crossing
     * read as a 3D flow instead of a pure Z animation.
     */
    y +=
      crossDepth *
      0.065;

    z +=
      ribbon *
      center *
      0.018;

    vDepth =
      z;

    /*
     * Energy.
     *
     * Inner capture is intentionally
     * more concentrated.
     */
    float boundaryEnergy =
      exp(
        -pow(
          (
            abs(y) -
            CORE_RADIUS
          ) /
          0.26,
          2.0
        )
      );

    float energy =
      center *
      (
        0.62 +
        boundaryEnergy *
        0.28
      );

    energy =
      mix(
        energy,
        energy * 1.45,
        uInnerCapture
      );

    vEnergy =
      clamp(
        energy,
        0.0,
        1.0
      );

    vec3 transformed =
      position;

    transformed.y =
      y;

    transformed.z =
      z;

    /*
     * Preserve the transformed local position for
     * procedural core occlusion in the fragment shader.
     */
    vLocalPosition =
      transformed;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(
        transformed,
        1.0
      );
  }
`;
export default plasmaVertexShader;