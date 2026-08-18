"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

type VoiceState = "listening" | "processing" | "speaking";

interface ChiefBrainProps {
    voiceState: VoiceState;
}

// 1. PARALLAX CAMERA RIG
function CameraRig() {
    useFrame((state) => {
        state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, state.pointer.x * 0.7, 0.05);
        state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, state.pointer.y * 0.7, 0.05);
        state.camera.lookAt(0, 0, 0);
    });
    return null;
}

// 2. ORGANIC DEFORMABLE PLASMA CORE (Otak Cair/Plasma Bergelombang)
function FluidCore({ voiceState }: { voiceState: VoiceState }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const pointsRef = useRef<THREE.Points>(null);

    // Buat geometri original untuk menyimpan posisi asli simpul (vertices)
    const count = 1600;
    const originalPositions = useMemo(() => {
        const pos = new Float32Array(count * 3);
        const radius = 1.1;
        for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        
        pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        pos[i * 3 + 2] = radius * Math.cos(phi);
        }
        return pos;
    }, []);

    useFrame((state) => {
        const t = state.clock.getElapsedTime();
        const speed = voiceState === "processing" ? 3.0 : voiceState === "speaking" ? 2.0 : 0.8;
        
        // Rotasi
        if (meshRef.current) {
        meshRef.current.rotation.y = t * 0.3 * speed;
        meshRef.current.rotation.x = t * 0.2;
        }
        if (pointsRef.current) {
        pointsRef.current.rotation.y = t * 0.3 * speed;
        pointsRef.current.rotation.x = t * 0.2;

        // Deformasi Gelombang Suara pada Simpul Point-Cloud
        const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
        const amp = voiceState === "speaking" ? 0.35 : voiceState === "processing" ? 0.2 : 0.06;

        for (let i = 0; i < count; i++) {
            const ox = originalPositions[i * 3];
            const oy = originalPositions[i * 3 + 1];
            const oz = originalPositions[i * 3 + 2];

            // Gelombang matematika dinamis
            const wave = Math.sin(ox * 4 + t * 6) * Math.cos(oy * 4 + t * 6) * Math.sin(oz * 4 + t * 6);
            const factor = 1 + wave * amp;

            pos[i * 3] = ox * factor;
            pos[i * 3 + 1] = oy * factor;
            pos[i * 3 + 2] = oz * factor;
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
        }
    });

    const color = voiceState === "processing" ? "#8b5cf6" : "#00f0ff";

    return (
        <group>
        {/* Outer Deformable Point Cloud Lattice */}
        <points ref={pointsRef}>
            <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array(originalPositions), 3]} />
            </bufferGeometry>
            <pointsMaterial size={0.03} color={color} transparent opacity={0.85} blending={THREE.AdditiveBlending} />
        </points>

        {/* Inner Wireframe Geometric Core */}
        <mesh ref={meshRef}>
            <octahedronGeometry args={[0.85, 4]} />
            <meshBasicMaterial color={color} wireframe transparent opacity={0.4} />
        </mesh>

        {/* Center Bright Energy Point */}
        <mesh>
            <sphereGeometry args={[0.35, 32, 32]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.95} />
        </mesh>
        </group>
    );
}

// 3. RADIAL AUDIO SPECTRUM EQUALIZER (Equalizer Spektrum Suara Melingkar)
function RadialSpectrumEqualizer({ voiceState }: { voiceState: VoiceState }) {
    const barsGroupRef = useRef<THREE.Group>(null);
    const barCount = 48;
    const radius = 2.2;

    const bars = useMemo(() => {
        const items = [];
        for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        items.push({ x, z, angle });
        }
        return items;
    }, [barCount, radius]);

    useFrame((state) => {
        if (!barsGroupRef.current) return;
        const t = state.clock.getElapsedTime();

        // Rotasi perlahan
        barsGroupRef.current.rotation.y = t * 0.15;

        // Animasi Tinggi Batang Equalizer Berdasarkan Mode Audio
        barsGroupRef.current.children.forEach((child, idx) => {
        let h = 0.1;
        if (voiceState === "speaking") {
            // Simulasi lonjakan audio equalizer dinamis
            h = 0.2 + Math.abs(Math.sin(t * 10 + idx * 0.5) * Math.cos(t * 15 + idx * 0.3)) * 1.2;
        } else if (voiceState === "processing") {
            h = 0.2 + Math.abs(Math.sin(t * 16 + idx * 0.8)) * 0.6;
        } else {
            // Listening (Pulsasi halus)
            h = 0.15 + Math.sin(t * 3 + idx * 0.2) * 0.08;
        }
        child.scale.set(1, h, 1);
        });
    });

    const barColor = voiceState === "processing" ? "#8b5cf6" : "#00f0ff";

    return (
        <group ref={barsGroupRef} rotation={[0.2, 0, 0.1]}>
        {bars.map((b, i) => (
            <mesh key={i} position={[b.x, 0, b.z]} rotation={[0, -b.angle, 0]}>
            <boxGeometry args={[0.035, 1, 0.035]} />
            <meshBasicMaterial color={barColor} transparent opacity={0.8} blending={THREE.AdditiveBlending} />
            </mesh>
        ))}
        </group>
    );
}

// 4. HOLOGRAM HUD RINGS & ORBITAL ACCENTS
function HolographicHUDRings({ voiceState }: { voiceState: VoiceState }) {
    const ring1 = useRef<THREE.Group>(null);
    const ring2 = useRef<THREE.Group>(null);

    useFrame((_, delta) => {
        const speed = voiceState === "processing" ? 2.5 : voiceState === "speaking" ? 1.5 : 0.8;
        if (ring1.current) ring1.current.rotation.z += delta * 0.5 * speed;
        if (ring2.current) ring2.current.rotation.z -= delta * 0.7 * speed;
    });

    return (
        <group>
        {/* Ring 1 - Concentric Outer */}
        <group ref={ring1} rotation={[Math.PI / 2.8, 0, 0]}>
            <mesh>
            <ringGeometry args={[2.8, 2.83, 64]} />
            <meshBasicMaterial color="#00f0ff" side={THREE.DoubleSide} transparent opacity={0.6} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh>
            <ringGeometry args={[3.0, 3.02, 64]} />
            <meshBasicMaterial color="#8b5cf6" side={THREE.DoubleSide} transparent opacity={0.4} blending={THREE.AdditiveBlending} />
            </mesh>
        </group>

        {/* Ring 2 - Tilted Orbital Ring */}
        <group ref={ring2} rotation={[-Math.PI / 3, Math.PI / 5, 0]}>
            <mesh>
            <ringGeometry args={[3.4, 3.42, 64]} />
            <meshBasicMaterial color="#00f0ff" side={THREE.DoubleSide} transparent opacity={0.5} blending={THREE.AdditiveBlending} />
            </mesh>
        </group>
        </group>
    );
}

// 5. AMBIENT ENERGY PARTICLES
function EnergyParticles({ voiceState }: { voiceState: VoiceState }) {
    const pointsRef = useRef<THREE.Points>(null);
    const count = 900;

    const positions = useMemo(() => {
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i++) {
        pos[i] = (Math.random() - 0.5) * 16;
        }
        return pos;
    }, [count]);

    useFrame((_, delta) => {
        if (pointsRef.current) {
        const speed = voiceState === "processing" ? 0.9 : voiceState === "speaking" ? 0.6 : 0.2;
        pointsRef.current.rotation.y += delta * speed;
        }
    });

    return (
        <points ref={pointsRef}>
        <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.035} color="#00f0ff" transparent opacity={0.7} blending={THREE.AdditiveBlending} />
        </points>
    );
}

// MAIN COMPONENT
export default function ChiefBrain({ voiceState }: ChiefBrainProps) {
    return (
        <div className="w-full h-screen relative bg-[#020617] flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 5.8], fov: 55 }} gl={{ antialias: true, alpha: false }}>
            <color attach="background" args={["#020617"]} />
            <ambientLight intensity={0.2} />

            <Float speed={1.5} rotationIntensity={0.4} floatIntensity={0.6}>
            <FluidCore voiceState={voiceState} />
            <RadialSpectrumEqualizer voiceState={voiceState} />
            <HolographicHUDRings voiceState={voiceState} />
            </Float>

            <EnergyParticles voiceState={voiceState} />
            <CameraRig />

            {/* WebGL Post-Processing Glow (Awwwards Sci-Fi Style) */}
            <EffectComposer multisampling={4}>
            <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.8} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
            </EffectComposer>
        </Canvas>
        </div>
    );
}