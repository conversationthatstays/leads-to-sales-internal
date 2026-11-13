import { getLeads } from "@/lib/data/leads";
import { getLeadSources, getPipelineStages, getProfiles, getProducts } from "@/lib/data/reference";
import { getCurrentProfile } from "@/lib/data/current-user";
import { LeadsToolbar } from "@/components/leads/leads-toolbar";
import { LeadsTable } from "@/components/leads/leads-table";
import { PaginationBar } from "@/components/shared/pagination-bar";

export const dynamic = "force-dynamic";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;

  const [sources, stages, profiles, products, { profile }] = await Promise.all([
    getLeadSources(),
    getPipelineStages(),
    getProfiles(),
    getProducts(),
    getCurrentProfile(),
  ]);

  const isAdmin = profile?.role === "admin";

  const { leads, total } = await getLeads(
    {
      search: params.q,
      stageKey: params.stage,
      priority: params.priority,
      sourceId: params.source,
      assignedTo: params.assignee,
    },
    page,
    25
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{total} leads in your workspace</p>
        </div>
      </div>

      <LeadsToolbar sources={sources} stages={stages} profiles={profiles} />
      <LeadsTable
        leads={leads}
        sources={sources}
        products={products}
        profiles={profiles}
        isAdmin={isAdmin}
      />
      <PaginationBar page={page} pageSize={25} total={total} />
    </div>
  );
}
