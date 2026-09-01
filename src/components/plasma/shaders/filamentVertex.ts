export const filamentVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uBranch;
  uniform float uRadius;
  uniform float uDepthBand;
  uniform float uAudio;

  varying float vAlpha;
  varying float vT;

  void main() {
    vT = uv.x;

    float x = position.x;
    float distance = abs(x);

    float orbitZone = 1.9;
    float centerWeight = 1.0 - clamp(distance / orbitZone, 0.0, 1.0);
    float orbit = centerWeight * centerWeight * (3.0 - 2.0 * centerWeight);

    float audioGain = 1.0 + uAudio * 0.9;

    // Thread wandering through the open field before it reaches the ring
    float wave =
      sin(x * 3.0 - uTime * 1.4 + uSeed) * 0.09 +
      sin(x * 7.0 + uTime * 2.1 + uSeed * 1.7) * 0.02;
    wave *= audioGain;

    float sideY = wave + uBranch * 0.01;

    // Orbit section — same polar wrap pattern used across the plasma system
    float normalized = clamp((x + orbitZone) / (orbitZone * 2.0), 0.0, 1.0);
    float theta =
      3.14159265 * (1.0 - normalized) +
      orbit * uTime * 0.7 * uBranch;

    float orbitX = cos(theta) * uRadius;
    float orbitY = uBranch * sin(theta) * uRadius;

    float ripple =
      sin(theta * 6.0 - uTime * 2.0 + uSeed) * (0.02 + uAudio * 0.03);

    float finalX = mix(x, orbitX, orbit);
    float finalY = mix(sideY, orbitY + ripple, orbit);
    float finalZ =
      uDepthBand * 0.08 +
      sin(theta * 3.0 - uTime + uSeed) * 0.01 * orbit;

    vec3 newPosition = vec3(finalX, finalY, finalZ);

    vAlpha = 0.55 + uAudio * 0.4;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  }
`;