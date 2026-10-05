"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { FunnelStageData } from "@/lib/data/dashboard";
import { Button } from "@/components/ui/button";
import { Layers, Orbit } from "lucide-react";

const SalesFunnel3D = dynamic(
  () => import("./sales-funnel-3d").then((m) => m.SalesFunnel3D),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[380px] w-full rounded-xl" />,
  }
);

const PipelineOrb3D = dynamic(
  () => import("../3d/pipeline-orb-3d").then((m) => m.PipelineOrb3D),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[380px] w-full rounded-xl" />,
  }
);

export function SalesFunnelSection({ stages }: { stages: FunnelStageData[] }) {
  const [viewMode, setViewMode] = useState<"funnel" | "orb">("funnel");

  return (
    <div className="relative space-y-2">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/40 p-1">
          <Button
            variant={viewMode === "funnel" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs gap-1.5 px-2.5 shadow-sm"
            onClick={() => setViewMode("funnel")}
          >
            <Layers className="h-3.5 w-3.5" />
            3D Funnel
          </Button>
          <Button
            variant={viewMode === "orb" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs gap-1.5 px-2.5 shadow-sm"
            onClick={() => setViewMode("orb")}
          >
            <Orbit className="h-3.5 w-3.5 text-primary" />
            3D Sphere
          </Button>
        </div>
      </div>

      {viewMode === "funnel" ? (
        <SalesFunnel3D stages={stages} />
      ) : (
        <PipelineOrb3D stages={stages} />
      )}
    </div>
  );
}
