import type { LeadsByStage } from "@/lib/data/reports";

export function FunnelMetrics({ stages }: { stages: LeadsByStage[] }) {
  const total = stages[0]?.count || 1;

  return (
    <div className="space-y-2.5">
      {stages.map((stage, i) => {
        const prev = i > 0 ? stages[i - 1].count : stage.count;
        const rate = prev > 0 ? Math.round((stage.count / prev) * 1000) / 10 : 0;
        const widthPct = Math.max(4, Math.round((stage.count / total) * 100));
        return (
          <div key={stage.name}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium">{stage.name}</span>
              <span className="text-muted-foreground">
                {stage.count} {i > 0 && <span className="ml-1.5">({rate}% from prev.)</span>}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${widthPct}%`, background: stage.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
