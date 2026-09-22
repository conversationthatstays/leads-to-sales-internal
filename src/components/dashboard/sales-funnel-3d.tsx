"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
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
    return new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false });
  }, [topW, botW]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const targetScale = hovered || active ? 1.035 : 1;
    meshRef.current.scale.x = THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 8, delta);
    meshRef.current.scale.y = THREE.MathUtils.damp(meshRef.current.scale.y, targetScale, 8, delta);
  });

  const intensity = maxCount > 0 ? 0.35 + 0.65 * (stage.count / maxCount) : 0.5;

  return (
    <group position={[0, y, -0.25]}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial
          color={stage.color}
          transparent
          opacity={active ? 0.95 : 0.72 * intensity + 0.15}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[geometry]} />
        <lineBasicMaterial color={stage.color} transparent opacity={0.5} />
      </lineSegments>

      <Html
        position={[0, -HEIGHT_PER_STAGE / 2, 0.6]}
        center
        distanceFactor={8}
        style={{ pointerEvents: "none" }}
      >
        <div className="flex flex-col items-center text-center select-none">
          <span className="text-[13px] font-semibold text-white drop-shadow-md whitespace-nowrap">{stage.label}</span>
          <span className="text-[11px] text-white/85 drop-shadow-md whitespace-nowrap">
            {stage.count} · {formatInrCompact(stage.value)}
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
    groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.15) * 0.08;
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
    <div className="relative h-[380px] w-full">
      <Canvas
        camera={{ position: [0, 0.4, 9], fov: 38 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 5, 6]} intensity={1.1} />
        <directionalLight position={[-4, -2, -3]} intensity={0.3} />
        <Scene stages={stages} activeKey={activeKey} onSelect={handleSelect} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[11px] text-muted-foreground">
        Click a stage to filter leads
      </p>
    </div>
  );
}
