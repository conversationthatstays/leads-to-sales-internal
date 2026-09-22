import { getPipelineBoard } from "@/lib/data/pipeline";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const { stages, leadsByStage } = await getPipelineBoard();

  return (
    <div className="mx-auto max-w-[1800px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pipeline</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Drag deals across stages, or use the stage menu on a card for keyboard access.</p>
      </div>
      <PipelineBoard stages={stages} leadsByStage={leadsByStage} />
    </div>
  );
}
