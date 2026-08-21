export const particleVertexShader = /* glsl */ `
uniform float uTime;
uniform float uAudio;

attribute float aSeed;
attribute float aCapture;
attribute float aBranch;

varying float vEnergy;
varying float vCapture;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

  float depth = clamp(
    1.0 - abs(mvPosition.z) * 0.045,
    0.42,
    1.0
  );

  float pulse =
    0.72 +
    0.28 * sin(
      uTime * 2.0 +
      aSeed * 0.13
    );

  float audioBoost =
    1.0 + uAudio * 0.65;

  float captureBoost =
    mix(0.72, 1.35, aCapture);

  float branchPulse =
    0.90 +
    0.10 * sin(
      uTime * 1.1 +
      aBranch * aSeed
    );

  gl_PointSize =
    2.4 *
    depth *
    pulse *
    audioBoost *
    captureBoost *
    branchPulse;

  gl_Position =
    projectionMatrix *
    mvPosition;

  vCapture = aCapture;

  vEnergy = clamp(
    depth *
    pulse *
    audioBoost *
    captureBoost,
    0.0,
    1.0
  );
}
`;

export const particleFragmentShader = /* glsl */ `
uniform float uAudio;

varying float vEnergy;
varying float vCapture;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);

  float softCore =
    1.0 - smoothstep(
      0.08,
      0.50,
      d
    );

  float glow =
    1.0 - smoothstep(
      0.0,
      0.50,
      d
    );

  vec3 blue = vec3(
    0.05,
    0.38,
    1.0
  );

  vec3 cyan = vec3(
    0.35,
    0.95,
    1.0
  );

  vec3 white = vec3(
    0.85,
    0.98,
    1.0
  );

  vec3 color = mix(
    blue,
    cyan,
    clamp(vEnergy * 0.9, 0.0, 1.0)
  );

  color = mix(
    color,
    white,
    vCapture * 0.45 + uAudio * 0.18
  );

  float alpha =
    softCore *
    (0.16 + vEnergy * 0.46) +
    glow * 0.06;

  if (alpha < 0.01) {
    discard;
  }

  gl_FragColor = vec4(
    color,
    alpha
  );
}
`;