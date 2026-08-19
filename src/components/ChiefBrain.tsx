"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

type VoiceState = "listening" | "processing" | "speaking";

interface ChiefBrainProps {
    voiceState: VoiceState;
}

function CustomFloat({ children }: { children: React.ReactNode }) {
    const groupRef = useRef<THREE.Group>(null);
    const timeRef = useRef(0);

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        timeRef.current += delta;
        const t = timeRef.current;
        
        groupRef.current.position.y = Math.sin(t * 1.2) * 0.15;
        groupRef.current.rotation.z = Math.sin(t * 0.8) * 0.03;
        groupRef.current.rotation.x = Math.cos(t * 0.8) * 0.03;
    });

    return <group ref={groupRef}>{children}</group>;
    }

    function ResponsiveSceneContainer({ children }: { children: React.ReactNode }) {
    const groupRef = useRef<THREE.Group>(null);
    const { viewport, size } = useThree();

    useFrame(() => {
        if (!groupRef.current) return;
        const isPortrait = size.width < size.height;
        const targetScale = isPortrait ? Math.min(viewport.width / 4.8, 0.65) : 1;
        groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    });

    return <group ref={groupRef}>{children}</group>;
}

function CameraRig() {
    useFrame((state) => {
        state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, state.pointer.x * 0.4, 0.05);
        state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, state.pointer.y * 0.4, 0.05);
        state.camera.lookAt(0, 0, 0);
    });
    return null;
}

function FluidCore({ voiceState }: { voiceState: VoiceState }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const pointsRef = useRef<THREE.Points>(null);
    const count = 1200;
    const timeRef = useRef(0);

    const [originalPositions, currentPositions] = useMemo(() => {
        const orig = new Float32Array(count * 3);
        const curr = new Float32Array(count * 3);
        const radius = 1.1;
        for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        orig[i * 3] = curr[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        orig[i * 3 + 1] = curr[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        orig[i * 3 + 2] = curr[i * 3 + 2] = radius * Math.cos(phi);
        }
        return [orig, curr];
    }, []);

    useFrame((_, delta) => {
        const speed = voiceState === "processing" ? 3.0 : voiceState === "speaking" ? 2.0 : 0.8;
        timeRef.current += delta * speed;
        const t = timeRef.current;

        if (meshRef.current) {
        meshRef.current.rotation.y = t * 0.3;
        meshRef.current.rotation.x = t * 0.2;
        }
        if (pointsRef.current) {
        pointsRef.current.rotation.y = t * 0.3;
        pointsRef.current.rotation.x = t * 0.2;

        const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
        const amp = voiceState === "speaking" ? 0.35 : voiceState === "processing" ? 0.2 : 0.06;

        for (let i = 0; i < count; i++) {
            const ox = originalPositions[i * 3];
            const oy = originalPositions[i * 3 + 1];
            const oz = originalPositions[i * 3 + 2];
            const wave = Math.sin(ox * 4 + t * 4) * Math.cos(oy * 4 + t * 4);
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
        <points ref={pointsRef}>
            <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[currentPositions, 3]} />
            </bufferGeometry>
            <pointsMaterial size={0.03} color={color} transparent opacity={0.85} blending={THREE.AdditiveBlending} />
        </points>
        <mesh ref={meshRef}>
            <octahedronGeometry args={[0.85, 3]} />
            <meshBasicMaterial color={color} wireframe transparent opacity={0.35} />
        </mesh>
        <mesh>
            <sphereGeometry args={[0.35, 24, 24]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
        </mesh>
        </group>
    );
}

function RadialSpectrumEqualizer({ voiceState }: { voiceState: VoiceState }) {
    const barsGroupRef = useRef<THREE.Group>(null);
    const timeRef = useRef(0);
    const barCount = 40;
    const radius = 2.0;

    const bars = useMemo(() => {
        const items = [];
        for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2;
        items.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, angle });
        }
        return items;
    }, [barCount, radius]);

    useFrame((_, delta) => {
        if (!barsGroupRef.current) return;
        timeRef.current += delta;
        const t = timeRef.current;

        barsGroupRef.current.rotation.y = t * 0.15;
        barsGroupRef.current.children.forEach((child, idx) => {
        let h = 0.1;
        if (voiceState === "speaking") {
            h = 0.2 + Math.abs(Math.sin(t * 8 + idx * 0.5) * Math.cos(t * 10 + idx * 0.3)) * 1.1;
        } else if (voiceState === "processing") {
            h = 0.2 + Math.abs(Math.sin(t * 12 + idx * 0.8)) * 0.5;
        } else {
            h = 0.12 + Math.sin(t * 2 + idx * 0.2) * 0.05;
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

function AdvancedHUDWaveRings({ voiceState }: { voiceState: VoiceState }) {
    const waveLineRef = useRef<THREE.Line>(null);
    const timeRef = useRef(0);
    const pointsCount = 120;
    const baseRadius = 2.8;

    const { waveGeometry, wavePositions } = useMemo(() => {
        const pos = new Float32Array((pointsCount + 1) * 3);
        const geom = new THREE.BufferGeometry();
        geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        return { waveGeometry: geom, wavePositions: pos };
    }, [pointsCount]);

    useFrame((_, delta) => {
        timeRef.current += delta;
        const t = timeRef.current;
        const speed = voiceState === "processing" ? 3.0 : voiceState === "speaking" ? 2.0 : 0.8;
        const amp = voiceState === "speaking" ? 0.4 : voiceState === "processing" ? 0.2 : 0.05;

        if (waveLineRef.current) {
        for (let i = 0; i <= pointsCount; i++) {
            const angle = (i / pointsCount) * Math.PI * 2;
            const wave = Math.sin(angle * 8 + t * 6 * speed) * Math.cos(angle * 4 - t * 3);
            const r = baseRadius + wave * amp;

            wavePositions[i * 3] = Math.cos(angle) * r;
            wavePositions[i * 3 + 1] = Math.sin(angle) * r;
            wavePositions[i * 3 + 2] = 0;
        }
        waveLineRef.current.geometry.attributes.position.needsUpdate = true;
        waveLineRef.current.rotation.z = t * 0.15;
        }
    });

    const mainColor = voiceState === "processing" ? "#a855f7" : "#00f0ff";

    return (
        <group rotation={[Math.PI / 2.6, 0, 0]}>
        {/* @ts-ignore */}
        <line ref={waveLineRef} geometry={waveGeometry}>
            <lineBasicMaterial color={mainColor} transparent opacity={0.85} />
        </line>
        </group>
    );
}

function HolographicGridFloor({ voiceState }: { voiceState: VoiceState }) {
    const gridRef = useRef<THREE.Group>(null);
    const timeRef = useRef(0);

    useFrame((_, delta) => {
        if (!gridRef.current) return;
        timeRef.current += delta;
        gridRef.current.position.z = (timeRef.current * 0.3) % 0.75;
    });

    const gridColor = voiceState === "processing" ? "#6d28d9" : "#0284c7";

    return (
        <group position={[0, -2.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <group ref={gridRef}>
            <gridHelper args={[24, 32, gridColor, gridColor]} position={[0, 0, 0]} />
        </group>
        </group>
    );
}

function HUDTargetBackdrop({ voiceState }: { voiceState: VoiceState }) {
    const color = voiceState === "processing" ? "#8b5cf6" : "#00f0ff";
    return (
        <group position={[0, 0, -3]}>
        <mesh>
            <boxGeometry args={[14, 0.01, 0.01]} />
            <meshBasicMaterial color={color} transparent opacity={0.08} />
        </mesh>
        <mesh>
            <boxGeometry args={[0.01, 14, 0.01]} />
            <meshBasicMaterial color={color} transparent opacity={0.08} />
        </mesh>
        </group>
    );
}

export default function ChiefBrain({ voiceState }: ChiefBrainProps) {
    return (
        <div className="w-full h-screen relative bg-[#020617] flex items-center justify-center overflow-hidden">
        <Canvas
            dpr={[1, 1.2]}
            camera={{ position: [0, 0, 5.5], fov: 50 }}
            gl={{ antialias: false, powerPreference: "low-power" }}
        >
            <color attach="background" args={["#020617"]} />
            <ambientLight intensity={0.2} />
            <HUDTargetBackdrop voiceState={voiceState} />
            <HolographicGridFloor voiceState={voiceState} />
            <ResponsiveSceneContainer>
            <CustomFloat>
                <FluidCore voiceState={voiceState} />
                <RadialSpectrumEqualizer voiceState={voiceState} />
                <AdvancedHUDWaveRings voiceState={voiceState} />
            </CustomFloat>
            </ResponsiveSceneContainer>
            <CameraRig />
            <EffectComposer multisampling={0}>
            <Bloom luminanceThreshold={0.4} luminanceSmoothing={0.7} height={200} intensity={0.8} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
            </EffectComposer>
        </Canvas>
        </div>
    );
}