export const filamentVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uBranch;
  uniform float uRadius;
  uniform float uDepthBand;

  varying float vCenter;
  varying float vFlow;
  varying float vDepth;
  varying float vEdge;

  void main() {
    float x = position.x;

    float center = exp(-pow(abs(x) / 1.55, 2.0));
    float inner = exp(-pow(x / 0.72, 2.0));
    float outer = exp(-pow(x / 1.75, 2.0));

    float orbitalArc =
      uBranch * uRadius *
      (inner * 1.05 + outer * 0.22);

    float primaryWave =
      sin(x * 2.55 - uTime * 0.92 + uSeed) *
      inner * 0.032;

    float secondaryWave =
      sin(x * 5.4 + uTime * 0.58 + uSeed * 1.7) *
      center * 0.010;

    float coreCurl =
      uBranch * inner *
      sin(x * 4.0 - uTime * 0.78 + uSeed) *
      0.020;

    float y =
      orbitalArc +
      primaryWave +
      secondaryWave +
      coreCurl;

    float crossing =
      sin(x * 1.75 + uSeed + uTime * 0.28) *
      exp(-pow(x / 1.05, 2.0)) *
      0.030;

    float z =
      uDepthBand *
      (0.055 + inner * 0.11) +
      crossing;

    z +=
      sin(x * 2.0 - uTime * 0.65 + uSeed) *
      center * 0.025;

    vCenter = center;
    vFlow = inner;
    vDepth = z;
    vEdge = abs(position.y);

    vec3 transformed = position;
    transformed.y = y;
    transformed.z = z;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(transformed, 1.0);
  }
`;

export const filamentFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudio;

  varying float vCenter;
  varying float vFlow;
  varying float vDepth;
  varying float vEdge;

  float hash(float n) {
    return fract(sin(n) * 43758.5453123);
  }

  void main() {
    float centerGlow =
      smoothstep(0.02, 0.80, vCenter);

    float corePulse =
      0.92 +
      0.08 * sin(uTime * 2.4);

    float audioBoost =
      1.0 + uAudio * 0.55;

    float frontBack =
      smoothstep(-0.14, 0.14, vDepth);

    float front = 0.86 + frontBack * 0.22;

    vec3 deepBlue = vec3(0.0, 0.12, 0.55);
    vec3 cyan = vec3(0.18, 0.82, 1.0);
    vec3 white = vec3(0.72, 0.96, 1.0);

    vec3 color =
      mix(deepBlue, cyan, centerGlow * 0.78);

    color =
      mix(color, white, vFlow * 0.42);

    color *=
      front *
      audioBoost *
      corePulse;

    /* Soft endpoint fade. */
    float endpoint =
      smoothstep(0.0, 0.10, gl_FragCoord.x * 0.0 + 1.0);

    /* Stable brightness variation without breaking continuity. */
    float shimmer =
      0.90 +
      0.10 * hash(
        floor(gl_FragCoord.y * 0.25 + uTime * 3.0)
      );

    float alpha =
      (0.20 + centerGlow * 0.42 + vFlow * 0.18) *
      shimmer *
      audioBoost *
      endpoint;

    alpha = clamp(alpha, 0.0, 0.78);

    gl_FragColor = vec4(color, alpha);
  }
`;