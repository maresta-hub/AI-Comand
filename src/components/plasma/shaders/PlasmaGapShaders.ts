export const GAP_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uAudio;
uniform float uSpeaking;
attribute float aProgress;
attribute float aAcross;
varying float vProgress;
varying float vAcross;
void main(){
  vProgress=aProgress; vAcross=aAcross;
  vec3 p=position;
  p.z += sin(aProgress*13.0-uTime*1.8)*(0.006+uAudio*0.012+uSpeaking*0.008);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}
`;

export const GAP_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uHot;
uniform float uTime;
uniform float uAudio;
uniform float uSpeaking;
uniform float uAudioAttack;
uniform float uIntensity;

varying float vProgress;
varying float vAcross;

float band(
  float x,
  float center,
  float width
) {
  float d =
    abs(
      x -
      center
    );

  return
    exp(
      -(
        d * d
      ) /
      max(
        width,
        0.0001
      )
    );
}

void main() {
  /*
   * Keep all energy inside the corridor.
   * The field fades hard toward both strand edges.
   */
  float corridor =
    smoothstep(
      0.08,
      0.22,
      vAcross
    ) *
    (
      1.0 -
      smoothstep(
        0.78,
        0.92,
        vAcross
      )
    );

  corridor =
    pow(
      corridor,
      1.35
    );

  float center =
    1.0 -
    abs(
      vAcross - 0.5
    ) * 2.0;

  center =
    pow(
      clamp(
        center,
        0.0,
        1.0
      ),
      2.8
    );

  float mainFlow =
    0.5 +
    0.5 *
    sin(
      vProgress * 20.0 -
      uTime * (
        3.2 +
        uAudio * 1.2
      )
    );

  float filamentCenter =
    0.5 +
    0.16 *
    sin(
      vProgress * 10.5 -
      uTime * 1.15
    );

  float filament =
    band(
      vAcross,
      filamentCenter,
      0.018
    );

  float secondCenter =
    0.5 +
    0.11 *
    sin(
      vProgress * 17.0 +
      uTime * 1.55 +
      1.7
    );

  float secondFilament =
    band(
      vAcross,
      secondCenter,
      0.026
    );

  float traveling =
    exp(
      -pow(
        fract(
          vProgress -
          uTime * (
            0.16 +
            uAudio * 0.08
          )
        ) -
        0.5,
        2.0
      ) /
      0.026
    );

  /*
   * Micro-lightning is segmented and sparse.
   * It lives only in the center corridor.
   */
  float boltA =
    step(
      0.79,
      0.5 +
      0.5 *
      sin(
        vProgress * 96.0 +
        sin(
          vProgress * 17.0 -
          uTime * 1.8
        ) *
        2.0
      )
    );

  float boltB =
    step(
      0.84,
      0.5 +
      0.5 *
      sin(
        vProgress * 149.0 -
        uTime * (
          4.0 +
          uAudio * 1.4
        ) +
        vAcross * 9.0
      )
    );

  float transientBurst =
    clamp(
      uAudioAttack * 5.0,
      0.0,
      1.0
    );

  float microLightning =
    boltA *
    boltB *
    pow(
      corridor,
      1.7
    ) *
    (
      0.62 +
      transientBurst * 1.35
    );

  float resonance =
    1.0 +
    uAudio * 0.72 +
    uSpeaking * 0.42;

  float energy =
    (
      corridor *
      (
        0.045 +
        center * 0.10 +
        mainFlow * 0.035
      ) +
      filament *
      (
        0.25 +
        uAudio * 0.10
      ) +
      secondFilament * 0.18 +
      traveling * center * 0.18 +
      microLightning *
      (
        0.34 +
        uAudio * 0.20 +
        uSpeaking * 0.10
      )
    ) *
    resonance *
    uIntensity;

  vec3 color =
    mix(
      uColor,
      uHot,
      clamp(
        0.08 +
        filament * 0.24 +
        secondFilament * 0.16 +
        microLightning * 0.24,
        0.0,
        0.62
      )
    );

  /*
   * Very low alpha: particles carry most of the visible volume.
   */
  gl_FragColor =
    vec4(
      color,
      energy * 0.145
    );
}
`;
export const GAP_PARTICLE_VERTEX = /* glsl */ `
uniform float uTime; uniform float uAudio; uniform float uSpeaking; attribute float aSeed; varying float vSeed;
void main(){
  vSeed=aSeed; vec3 p=position; p.z+=sin(uTime*2.5+aSeed*13.0)*(0.018+uAudio*0.018+uSpeaking*0.010);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_PointSize=(2.2+3.2*(0.5+0.5*sin(uTime*4.0+aSeed*17.0)))*(1.0+uAudio*0.48+uSpeaking*0.22)/max(1.0,-mv.z);
  gl_Position=projectionMatrix*mv;
}
`;

export const GAP_PARTICLE_FRAGMENT = /* glsl */ `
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
  ) discard;

  float halo =
    smoothstep(
      0.5,
      0.0,
      d
    );

  float core =
    smoothstep(
      0.16,
      0.0,
      d
    );

  float pulse =
    0.74 +
    0.26 *
    sin(
      uTime * 5.0 +
      vSeed * 19.0
    );

  float alpha =
    (
      halo * 0.28 +
      core * 1.15
    ) *
    (
      0.52 +
      uAudio * 0.42 +
      uSpeaking * 0.24
    ) *
    pulse;

  gl_FragColor =
    vec4(
      uColor,
      alpha
    );
}
`;