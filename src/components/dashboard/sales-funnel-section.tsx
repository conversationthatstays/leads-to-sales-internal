"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { FunnelStageData } from "@/lib/data/dashboard";

const SalesFunnel3D = dynamic(() => import("./sales-funnel-3d").then((m) => m.SalesFunnel3D), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-xl" />,
});

export function SalesFunnelSection({ stages }: { stages: FunnelStageData[] }) {
  return <SalesFunnel3D stages={stages} />;
}
