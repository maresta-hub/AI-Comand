"use client";

import {
  useEffect,
  useMemo,
} from "react";

import { useFrame } from "@react-three/fiber";

import * as THREE from "three";

import analyticFlowY from "./flow/analyticFlow";
import {
  particleVertexShader,
  particleFragmentShader,
} from "./shaders/particleShader";

interface PlasmaParticlesProps {
  audioLevel?: number;
}

export default function PlasmaParticles({
  audioLevel = 0,
}: PlasmaParticlesProps) {
  const particleData = useMemo(() => {
    const count = 1600;

    const positions = new Float32Array(count * 3);
    const baseX = new Float32Array(count);
    const baseY = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const branch = new Float32Array(count);
    const radius = new Float32Array(count);
    const capture = new Float32Array(count);
    const seed = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 6.7;

      const center = Math.exp(
        -Math.pow(Math.abs(x) / 1.85, 2),
      );

      const isInner = Math.random() > 0.70;
      const branchSign = Math.random() > 0.5 ? 1 : -1;

      const orbitRadius = isInner
        ? 0.24 + Math.random() * 0.10
        : 0.46 + Math.random() * 0.25;

      const y =
        branchSign *
          orbitRadius *
          center *
          (isInner ? 0.86 : 0.72) +
        (Math.random() * 2 - 1) *
          (isInner ? 0.012 : 0.018 + center * 0.05);

      const z =
        (Math.random() * 2 - 1) *
        (isInner ? 0.045 : 0.035 + center * 0.10);

      baseX[i] = x;
      baseY[i] = y;
      baseZ[i] = z;
      branch[i] = branchSign;
      radius[i] = orbitRadius;
      capture[i] = isInner ? 1 : 0;
      seed[i] = Math.random() * 100;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }

    return {
      count,
      positions,
      baseX,
      baseY,
      baseZ,
      branch,
      radius,
      capture,
      seed,
    };
  }, []);

  const particleGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        particleData.positions.slice(),
        3,
      ),
    );

    geometry.setAttribute(
      "aSeed",
      new THREE.BufferAttribute(
        particleData.seed.slice(),
        1,
      ),
    );

    geometry.setAttribute(
      "aCapture",
      new THREE.BufferAttribute(
        particleData.capture.slice(),
        1,
      ),
    );

    geometry.setAttribute(
      "aBranch",
      new THREE.BufferAttribute(
        particleData.branch.slice(),
        1,
      ),
    );

    return geometry;
  }, [particleData]);

  const particleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
      },
    });
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const audio = THREE.MathUtils.clamp(
      audioLevel,
      0,
      1,
    );

    particleMaterial.uniforms.uTime.value = time;
    particleMaterial.uniforms.uAudio.value = THREE.MathUtils.lerp(
      particleMaterial.uniforms.uAudio.value,
      audio,
      0.12,
    );

    const attribute =
      particleGeometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;

    for (let i = 0; i < particleData.count; i++) {
      const x = particleData.baseX[i];

      const y =
        analyticFlowY({
          x,
          branch: particleData.branch[i],
          radius: particleData.radius[i],
          time,
          seed: particleData.seed[i],
          audio,
          capture: particleData.capture[i],
        }) +
        particleData.baseY[i] *
          (particleData.capture[i] ? 0.16 : 0.25);

      const center = Math.exp(
        -Math.pow(x / 1.55, 2),
      );

      const z =
        particleData.baseZ[i] +
        particleData.branch[i] *
          Math.exp(-Math.pow(x / 0.72, 2)) *
          (particleData.capture[i] ? 0.085 : 0.065) +
        Math.sin(
          time * 1.4 + particleData.seed[i],
        ) *
          center *
          (particleData.capture[i] ? 0.012 : 0.008);

      attribute.setXYZ(i, x, y, z);
    }

    attribute.needsUpdate = true;
  });

  useEffect(() => {
    return () => {
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [particleGeometry, particleMaterial]);

  return (
    <points
      geometry={particleGeometry}
      material={particleMaterial}
    />
  );
}