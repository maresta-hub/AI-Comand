export const filamentFragmentShader = /* glsl */ `
  uniform float uAudio;
  uniform float uTime;
  uniform float uSeed;

  varying float vAlpha;
  varying float vT;

  void main() {
    vec3 cyan = vec3(0.451, 0.937, 1.0);
    vec3 electric = vec3(0.165, 0.549, 1.0);
    vec3 violet = vec3(0.451, 0.361, 1.0);

    float mixA = 0.5 + 0.5 * sin(vT * 6.283 + uTime * 0.6 + uSeed);
    vec3 color = mix(cyan, electric, mixA);
    color = mix(color, violet, smoothstep(0.7, 1.0, mixA));

    float flicker = 0.85 + 0.15 * sin(uTime * 5.0 + vT * 20.0 + uSeed * 3.0);

    float alpha = vAlpha * flicker * (0.5 + uAudio * 0.5);

    gl_FragColor = vec4(color, alpha);
  }
`;