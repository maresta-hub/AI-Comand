"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { plasmaFragment, quadVertex } from "./shaders/continuum";
import { particleVertex, particleFragment } from "./shaders/ionParticles";
import { seededRandom } from "./seededRandom";
import { defaults, type PlasmaFieldProps } from "./fieldTypes";

// A deterministic seed prevents the star field from changing when React remounts it.
function createParticles() {
  const pos: number[] = [],
    data: number[] = [];
  const rnd = seededRandom(712359);
  function push(group: number, a: number, b: number, k: number, h: number) {
    pos.push(group, 0, 0);
    data.push(a, b, k, h);
  }
  for (let i = 0; i < 10500; i++) push(0, rnd(), rnd(), rnd(), rnd());
  for (let layer = 0; layer < 3; layer++)
    for (let side = 0; side < 2; side++) {
      for (let col = 0; col < 196; col++)
        for (let row = 0; row < 28; row++)
          push(
            1,
            (col + rnd() * 0.14) / 196,
            (row + rnd() * 0.16) / 28,
            (layer + (row % 2 === 0 ? 0.25 : 0.75)) / 3,
            side,
          );
    }
  for (let i = 0; i < 1550; i++) push(2, rnd(), rnd(), rnd(), rnd());
  for (let i = 0; i < 2250; i++) push(3, rnd(), rnd(), rnd(), rnd());
  return { pos: new Float32Array(pos), data: new Float32Array(data) };
}

export default function PlasmaField({
  voiceState,
  signal,
  tuning = defaults,
  onStats,
}: PlasmaFieldProps) {
  const field = useRef<THREE.ShaderMaterial>(null);
  const dust = useRef<THREE.ShaderMaterial>(null);
  const reduced = useRef(false);
  const perf = useRef({ count: 0, elapsed: 0, slow: 0, fast: 0 });
  const cursor = useRef(new THREE.Vector2());
  const impulse = useRef(0);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      cursor.current.set(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      );
    };
    const leave = () => cursor.current.set(0, 0);
    const burst = (e: PointerEvent) => {
      if ((e.target as Element)?.closest("button,dialog,a,input")) return;
      impulse.current = 1;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", burst);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", burst);
      window.removeEventListener("blur", leave);
    };
  }, []);
  useEffect(() => {
    impulse.current = 1;
  }, [voiceState]);
  const particles = useMemo(() => createParticles(), []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uPulse: { value: 0 },
      uBass: { value: 0 },
      uAir: { value: 0 },
      uThink: { value: 0 },
      uTalk: { value: 0 },
      uListen: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uImpact: { value: 0 },
      uEnergy: { value: 1 },
      uWave: { value: 1 },
      uWarp: { value: 1 },
      uBloom: { value: 1 },
      uViolet: { value: 1 },
      uDensity: { value: 1 },
      uScale: { value: 1 },
      uTrail: { value: new THREE.Vector4() },
      uPixel: { value: 1 },
      uExtent: { value: new THREE.Vector2(2, 1.35) },
    }),
    [],
  );
  useEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      reduced.current = pref.matches;
    };
    change();
    pref.addEventListener("change", change);
    return () => pref.removeEventListener("change", change);
  }, []);
  useFrame(({ size, gl, setDpr }, delta) => {
    const f = field.current,
      d = dust.current;
    if (!f || !d) return;
    const v = f.uniforms;
    const dt = Math.min(0.07, delta);
    const follow = (name: string, target: number, rate: number) => {
      v[name].value = THREE.MathUtils.damp(v[name].value, target, rate, dt);
    };
    const sig = signal.current;
    // A short acoustic envelope travels from the shoulders to the outer tips.
    const t = v.uTrail.value as THREE.Vector4;
    const damp = THREE.MathUtils.damp;
    t.set(
      damp(t.x, sig.level, 32, dt),
      damp(t.y, t.x, 23, dt),
      damp(t.z, t.y, 20, dt),
      damp(t.w, t.z, 15, dt),
    );
    v.uPointer.value.lerp(cursor.current, 1 - Math.exp(-3.5 * dt));
    if (reduced.current) v.uPointer.value.set(0, 0);
    v.uImpact.value = reduced.current ? 0 : impulse.current;
    impulse.current = Math.max(0, impulse.current - dt * 0.85);
    follow("uEnergy", tuning.energy, 8);
    follow("uDensity", tuning.particles, 8);
    follow("uScale", tuning.scale, 8);
    follow("uWave", tuning.wave, 8);
    follow("uWarp", tuning.turbulence, 8);
    follow("uBloom", tuning.bloom, 8);
    follow("uViolet", tuning.violet, 8);
    const stats = perf.current;
    if (document.hidden || delta > 1) {
      stats.count = stats.elapsed = 0;
    } else {
      stats.elapsed += delta;
      stats.count++;
      if (stats.elapsed >= 1.2) {
        const fps = Math.round(stats.count / stats.elapsed);
        const dpr = gl.getPixelRatio();
        stats.slow = fps < 33 ? stats.slow + 1 : 0;
        stats.fast = fps > 55 ? stats.fast + 1 : 0;
        // Hysteresis avoids oscillating around one noisy frame sample.
        const cap = Math.min(
          devicePixelRatio,
          1.4,
          Math.sqrt(2400000 / (size.width * size.height)),
        );
        const floor = Math.min(0.72, cap);
        if (dpr > cap + 0.01 || (stats.slow >= 2 && dpr > floor + 0.01)) {
          setDpr(Math.max(floor, Math.min(cap, dpr * 0.83)));
          stats.slow = 0;
        } else if (stats.fast >= 6 && dpr < cap - 0.05) {
          setDpr(Math.min(cap, dpr + 0.1));
          stats.fast = 0;
        }
        onStats?.({
          fps,
          resolution: gl.domElement.width + " × " + gl.domElement.height,
          points: particles.pos.length / 3,
        });
        stats.count = stats.elapsed = 0;
      }
    }
    follow("uListen", +(voiceState === "listening"), 4);
    follow("uThink", +(voiceState === "processing"), 4);
    follow("uTalk", +(voiceState === "speaking"), 5);
    follow("uPulse", sig.level, sig.level > v.uPulse.value ? 42 : 12);
    follow("uBass", sig.bass, 19);
    follow("uAir", sig.presence, 24);
    const speed =
      0.405 +
      0.57 * v.uListen.value -
      2.58 * v.uThink.value +
      0.68 * v.uTalk.value +
      1.83 * v.uPulse.value;
    v.uTime.value += dt * (reduced.current ? 0.09 : 1);
    v.uPhase.value +=
      dt * speed * tuning.rotation * (reduced.current ? 0.08 : 1);
    const radius =
      Math.min(
        size.width * 0.389,
        size.height * (size.height < 560 ? 0.343 : 0.362),
      ) * v.uScale.value;
    v.uExtent.value.set(size.width / (2 * radius), size.height / (2 * radius));
    v.uPixel.value =
      gl.getPixelRatio() * Math.max(0.84, Math.min(1.45, radius / 274));
    for (const name in v) d.uniforms[name].value = v[name].value;
  });
  return (
    <group>
      <mesh frustumCulled={false} renderOrder={-2}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={field}
          uniforms={uniforms}
          vertexShader={quadVertex}
          fragmentShader={plasmaFragment}
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <points frustumCulled={false} renderOrder={1}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particles.pos, 3]}
          />
          <bufferAttribute
            attach="attributes-seed"
            args={[particles.data, 4]}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={dust}
          uniforms={uniforms}
          vertexShader={particleVertex}
          fragmentShader={particleFragment}
          depthWrite={false}
          depthTest={false}
          transparent
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
