"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sphere, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { FunnelStageData } from "@/lib/data/dashboard";
import { formatInrCompact } from "@/lib/format";

function StageNode({
  stage,
  index,
  total,
}: {
  stage: FunnelStageData;
  index: number;
  total: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const angle = (index / total) * Math.PI * 2;
  const radius = 2.4;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const y = Math.sin(angle * 2) * 0.5;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.x = t * 0.8 + index;
      ringRef.current.rotation.y = t * 0.5;
    }
  });

  const nodeScale = Math.max(0.35, Math.min(0.75, (stage.count / 10) * 0.5 + 0.35));

  return (
    <group position={[x, y, z]}>
      <Float speed={2.5} rotationIntensity={0.6} floatIntensity={0.8}>
        <mesh ref={meshRef} scale={nodeScale}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshStandardMaterial
            color={stage.color}
            emissive={stage.color}
            emissiveIntensity={0.4}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>

        <mesh ref={ringRef} scale={nodeScale * 1.5}>
          <ringGeometry args={[0.9, 1.05, 32]} />
          <meshBasicMaterial
            color={stage.color}
            side={THREE.DoubleSide}
            transparent
            opacity={0.6}
          />
        </mesh>
      </Float>
    </group>
  );
}

function CentralCore() {
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.2;
      coreRef.current.rotation.x = t * 0.1;
    }
  });

  return (
    <group>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial
          color="#6366f1"
          wireframe
          transparent
          opacity={0.35}
        />
      </mesh>
      <Sphere args={[0.7, 32, 32]}>
        <meshStandardMaterial
          color="#4f46e5"
          emissive="#6366f1"
          emissiveIntensity={0.6}
          roughness={0.1}
          metalness={0.9}
        />
      </Sphere>
    </group>
  );
}

function OrbitingScene({ stages }: { stages: FunnelStageData[] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.15;
    }
  });

  return (
    <group ref={groupRef}>
      <CentralCore />
      {stages.map((stage, i) => (
        <StageNode
          key={stage.key}
          stage={stage}
          index={i}
          total={stages.length}
        />
      ))}
    </group>
  );
}

export function PipelineOrb3D({ stages }: { stages: FunnelStageData[] }) {
  const totalVal = useMemo(
    () => stages.reduce((acc, s) => acc + s.value, 0),
    [stages]
  );
  const totalCount = useMemo(
    () => stages.reduce((acc, s) => acc + s.count, 0),
    [stages]
  );

  return (
    <div className="relative h-[380px] w-full select-none overflow-hidden rounded-xl bg-gradient-to-b from-background/40 to-background/90 p-2">
      <Canvas
        camera={{ position: [0, 2, 5.5], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
      >
        <OrbitControls enableZoom={true} maxDistance={10} minDistance={3} />
        <ambientLight intensity={0.7} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#ec4899" />
        <OrbitingScene stages={stages} />
      </Canvas>

      {/* Floating telemetry HUD */}
      <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-border/60 bg-card/60 p-2.5 backdrop-blur-md">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Pipeline Velocity Sphere
        </div>
        <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
          {totalCount} active deals · {formatInrCompact(totalVal)}
        </p>
      </div>

      <div className="pointer-events-none absolute bottom-3 right-3 flex flex-wrap items-center gap-2 max-w-[280px] justify-end">
        {stages.map((s) => (
          <div
            key={s.key}
            className="flex items-center gap-1 rounded-md border border-border/40 bg-card/70 px-2 py-0.5 text-[11px] backdrop-blur-sm"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-muted-foreground">{s.label}:</span>
            <span className="font-medium text-foreground">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
