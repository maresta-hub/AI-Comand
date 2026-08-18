"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type VoiceState = "listening" | "processing" | "speaking";

interface ChiefBrainProps {
    voiceState: VoiceState;
}

// Inti Utama Berpijar (Glowing Core)
function CoreOrb({ voiceState }: { voiceState: VoiceState }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const glowRef = useRef<THREE.Mesh>(null);

    useFrame((state, delta) => {
        const t = state.clock.getElapsedTime();
        if (meshRef.current) {
        meshRef.current.rotation.y = t * (voiceState === "processing" ? 1.5 : 0.5);
        meshRef.current.rotation.z = t * 0.2;
        }
        if (glowRef.current) {
        const pulse = Math.sin(t * (voiceState === "speaking" ? 6 : 2)) * 0.15 + 1;
        glowRef.current.scale.set(pulse, pulse, pulse);
        }
    });

    const coreColor = voiceState === "processing" ? "#8b5cf6" : "#00f0ff";

    return (
        <group>
        {/* Inner Dense Energy Core */}
        <mesh ref={meshRef}>
            <icosahedronGeometry args={[1.2, 16]} />
            <meshBasicMaterial
            color={coreColor}
            wireframe
            transparent
            opacity={0.8}
            />
        </mesh>

        {/* Volumetric Core Glow Aura */}
        <mesh ref={glowRef}>
            <sphereGeometry args={[1.4, 32, 32]} />
            <meshBasicMaterial
            color={coreColor}
            transparent
            opacity={0.35}
            blending={THREE.AdditiveBlending}
            />
        </mesh>

        {/* Deep Center Purity Orb */}
        <mesh>
            <sphereGeometry args={[0.7, 32, 32]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
        </mesh>
        </group>
    );
}

// Cincin HUD Sci-Fi Berlapis (Concentric Sci-Fi Rings)
function SciFiRings({ voiceState }: { voiceState: VoiceState }) {
    const ring1 = useRef<THREE.Group>(null);
    const ring2 = useRef<THREE.Group>(null);

    useFrame((_, delta) => {
        const mult = voiceState === "processing" ? 2.5 : 1.0;
        if (ring1.current) ring1.current.rotation.z += delta * 0.4 * mult;
        if (ring2.current) ring2.current.rotation.z -= delta * 0.6 * mult;
    });

    return (
        <group>
        {/* Cincin Utama 1 */}
        <group ref={ring1} rotation={[Math.PI / 2.5, 0, 0]}>
            <mesh>
            <ringGeometry args={[2.2, 2.24, 64]} />
            <meshBasicMaterial color="#00f0ff" side={THREE.DoubleSide} transparent opacity={0.6} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh>
            <ringGeometry args={[2.4, 2.42, 64]} />
            <meshBasicMaterial color="#8b5cf6" side={THREE.DoubleSide} transparent opacity={0.4} blending={THREE.AdditiveBlending} />
            </mesh>
        </group>

        {/* Cincin Utama 2 */}
        <group ref={ring2} rotation={[-Math.PI / 3, Math.PI / 6, 0]}>
            <mesh>
            <ringGeometry args={[2.8, 2.83, 64]} />
            <meshBasicMaterial color="#00f0ff" side={THREE.DoubleSide} transparent opacity={0.5} blending={THREE.AdditiveBlending} />
            </mesh>
        </group>
        </group>
    );
}

// Ribbon Gelombang Suara Horizontal (Voice Waveform Ribbons)
function WaveformRibbons({ voiceState }: { voiceState: VoiceState }) {
    const lineRef = useRef<THREE.LineSegments>(null);

    const count = 120;
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 6);
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        return geo;
    }, [count]);

    useFrame((state) => {
        if (!lineRef.current) return;
        const t = state.clock.getElapsedTime();
        const pos = lineRef.current.geometry.attributes.position.array as Float32Array;

        const amp = voiceState === "speaking" ? 0.8 : voiceState === "processing" ? 0.4 : 0.15;
        const freq = voiceState === "speaking" ? 5 : 2;

        for (let i = 0; i < count; i++) {
        const x1 = (i / count - 0.5) * 12;
        const x2 = ((i + 1) / count - 0.5) * 12;

        const y1 = Math.sin(x1 * freq + t * 4) * amp * Math.cos(x1 * 0.5);
        const y2 = Math.sin(x2 * freq + t * 4) * amp * Math.cos(x2 * 0.5);

        const idx = i * 6;
        pos[idx] = x1;
        pos[idx + 1] = y1;
        pos[idx + 2] = 0;

        pos[idx + 3] = x2;
        pos[idx + 4] = y2;
        pos[idx + 5] = 0;
        }
        lineRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <group>
        <lineSegments ref={lineRef} geometry={geometry}>
            <lineBasicMaterial color="#00f0ff" transparent opacity={0.8} linewidth={2} blending={THREE.AdditiveBlending} />
        </lineSegments>
        </group>
    );
}

// Partikel Energi Melayang
function EnergyParticles({ voiceState }: { voiceState: VoiceState }) {
    const pointsRef = useRef<THREE.Points>(null);
    const count = 600;

    const [positions] = useMemo(() => {
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i++) {
        pos[i] = (Math.random() - 0.5) * 14;
        }
        return [pos];
    }, [count]);

    useFrame((_, delta) => {
        if (pointsRef.current) {
        const speed = voiceState === "processing" ? 0.8 : 0.2;
        pointsRef.current.rotation.y += delta * speed;
        }
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <pointsMaterial size={0.04} color="#00f0ff" transparent opacity={0.6} blending={THREE.AdditiveBlending} />
        </points>
    );
}

export default function ChiefBrain({ voiceState }: ChiefBrainProps) {
    return (
        <div className="w-full h-screen relative bg-[#020617] flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 5.5], fov: 55 }}>
            <ambientLight intensity={0.2} />
            <pointLight position={[0, 0, 2]} intensity={2} color="#00f0ff" />

            <Float speed={1.5} rotationIntensity={0.5} floatIntensity={0.8}>
            <CoreOrb voiceState={voiceState} />
            <SciFiRings voiceState={voiceState} />
            <WaveformRibbons voiceState={voiceState} />
            </Float>

            <EnergyParticles voiceState={voiceState} />
            <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
        </Canvas>
        </div>
    );
}