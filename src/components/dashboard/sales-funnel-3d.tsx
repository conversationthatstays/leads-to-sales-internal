"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useRouter } from "next/navigation";
import type { FunnelStageData } from "@/lib/data/dashboard";
import { formatInrCompact } from "@/lib/format";

const TOP_WIDTH = 5.2;
const BOTTOM_WIDTH = 0.9;
const HEIGHT_PER_STAGE = 0.72;
const GAP = 0.05;

function stageWidth(index: number, total: number) {
  const t = index / Math.max(1, total - 1);
  return TOP_WIDTH - (TOP_WIDTH - BOTTOM_WIDTH) * t;
}

function FunnelSegment({
  index, total, stage, maxCount, active, onClick,
}: {
  index: number;
  total: number;
  stage: FunnelStageData;
  maxCount: number;
  active: boolean;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const topW = stageWidth(index, total);
  const botW = stageWidth(index + 1, total);
  const y = -(index * (HEIGHT_PER_STAGE + GAP));

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-topW / 2, 0);
    shape.lineTo(topW / 2, 0);
    shape.lineTo(botW / 2, -HEIGHT_PER_STAGE);
    shape.lineTo(-botW / 2, -HEIGHT_PER_STAGE);
    shape.lineTo(-topW / 2, 0);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
  }, [topW, botW]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const targetScale = hovered || active ? 1.06 : 1;
    meshRef.current.scale.x = THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 10, delta);
    meshRef.current.scale.y = THREE.MathUtils.damp(meshRef.current.scale.y, targetScale, 10, delta);
    meshRef.current.scale.z = THREE.MathUtils.damp(meshRef.current.scale.z, targetScale, 10, delta);
  });

  const intensity = maxCount > 0 ? 0.4 + 0.6 * (stage.count / maxCount) : 0.5;

  return (
    <group position={[0, y, -0.25]}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <meshStandardMaterial
          color={stage.color}
          transparent
          opacity={hovered || active ? 0.95 : 0.75 * intensity + 0.18}
          roughness={0.2}
          metalness={0.3}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[geometry]} />
        <lineBasicMaterial color={hovered || active ? "#ffffff" : stage.color} transparent opacity={hovered || active ? 0.9 : 0.4} />
      </lineSegments>

      <Html
        position={[0, -HEIGHT_PER_STAGE / 2, 0.65]}
        center
        distanceFactor={8}
        style={{ pointerEvents: "none" }}
      >
        <div className={`flex flex-col items-center text-center select-none transition-transform duration-200 ${hovered || active ? "scale-110" : ""}`}>
          <span className="text-[13px] font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap">
            {stage.label}
          </span>
          <span className="text-[11px] font-medium text-white/95 drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] whitespace-nowrap">
            {stage.count} deals · {formatInrCompact(stage.value)}
          </span>
        </div>
      </Html>
    </group>
  );
}

function Scene({
  stages, activeKey, onSelect,
}: { stages: FunnelStageData[]; activeKey: string | null; onSelect: (key: string) => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const maxCount = Math.max(1, ...stages.map((s) => s.count));

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.05;
  });

  return (
    <group ref={groupRef} position={[0, (stages.length - 1) * (HEIGHT_PER_STAGE + GAP) * 0.5, 0]}>
      {stages.map((stage, i) => (
        <FunnelSegment
          key={stage.key}
          index={i}
          total={stages.length}
          stage={stage}
          maxCount={maxCount}
          active={activeKey === stage.key}
          onClick={() => onSelect(stage.key)}
        />
      ))}
    </group>
  );
}

export function SalesFunnel3D({ stages }: { stages: FunnelStageData[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const router = useRouter();

  function handleSelect(key: string) {
    setActiveKey((prev) => (prev === key ? null : key));
    router.push(`/leads?stage=${key}`);
  }

  return (
    <div className="relative h-[390px] w-full rounded-xl overflow-hidden cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 0.3, 9], fov: 38 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <OrbitControls
          enableZoom={true}
          maxPolarAngle={Math.PI / 1.7}
          minPolarAngle={Math.PI / 3.2}
          maxDistance={14}
          minDistance={5}
        />
        <ambientLight intensity={0.9} />
        <directionalLight position={[5, 6, 7]} intensity={1.4} />
        <directionalLight position={[-5, -3, -4]} intensity={0.4} color="#6366f1" />
        <Scene stages={stages} activeKey={activeKey} onSelect={handleSelect} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-border/40 bg-card/75 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur-md">
        <span>👆 Click stage to filter</span>
        <span>•</span>
        <span>🔄 Drag to rotate 3D</span>
      </div>
    </div>
  );
}
