"use client";

import {
  useEffect,
  useMemo,
} from "react";

import { useFrame } from "@react-three/fiber";

import * as THREE from "three";

import {
  filamentVertexShader,
  filamentFragmentShader,
} from "./shaders/filamentShader";

interface PlasmaFilamentsProps {
  audioLevel?: number;
}

const FIELD_WIDTH = 36.0;
const FILAMENT_POINTS = 520;

export default function PlasmaFilaments({
  audioLevel = 0,
}: PlasmaFilamentsProps) {
  const filaments = useMemo(() => {
    const configs = [
      {
        branch: 1,
        radius: 0.48,
        seed: 2.2,
      },
      {
        branch: -1,
        radius: 0.52,
        seed: 5.1,
      },
      {
        branch: 1,
        radius: 0.66,
        seed: 8.3,
      },
    ];

    return configs.map(({ branch, radius, seed }) => {
      const geometry = new THREE.BufferGeometry();

      const positions = new Float32Array(
        FILAMENT_POINTS * 3,
      );

      const uvs = new Float32Array(
        FILAMENT_POINTS * 2,
      );

      for (let i = 0; i < FILAMENT_POINTS; i++) {
        const t = i / (FILAMENT_POINTS - 1);
        const x = (t - 0.5) * FIELD_WIDTH;

        positions[i * 3] = x;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = 0;

        uvs[i * 2] = t;
        uvs[i * 2 + 1] = 0.5;
      }

      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );

      geometry.setAttribute(
        "uv",
        new THREE.BufferAttribute(uvs, 2),
      );

      const material = new THREE.ShaderMaterial({
        vertexShader: filamentVertexShader,
        fragmentShader: filamentFragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: {
            value: 0,
          },
          uSeed: {
            value: seed,
          },
          uBranch: {
            value: branch,
          },
          uRadius: {
            value: radius,
          },
          uDepthBand: {
            value: branch * 0.90,
          },
          uAudio: {
            value: 0,
          },
        },
      });

      const line = new THREE.Line(
        geometry,
        material,
      );

      line.frustumCulled = false;

      return {
        geometry,
        material,
        line,
      };
    });
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const audio = THREE.MathUtils.clamp(
      audioLevel,
      0,
      1,
    );

    filaments.forEach(({ material }) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uAudio.value =
        THREE.MathUtils.lerp(
          material.uniforms.uAudio.value,
          audio,
          0.10,
        );
    });
  });

  useEffect(() => {
    return () => {
      filaments.forEach(({ geometry, material }) => {
        geometry.dispose();
        material.dispose();
      });
    };
  }, [filaments]);

  return (
    <group>
      {filaments.map(({ line }, index) => (
        <primitive
          key={`plasma-filament-${index}`}
          object={line}
        />
      ))}
    </group>
  );
}