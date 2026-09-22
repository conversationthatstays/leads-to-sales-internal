import { getFollowUpsByView } from "@/lib/data/followups";
import { getCurrentProfile } from "@/lib/data/current-user";
import { FollowUpRow } from "@/components/followups/followup-row";
import { EmptyState } from "@/components/shared/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PhoneCall } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage({
  searchParams,
}: { searchParams: Promise<{ view?: string }> }) {
  const { view = "today" } = await searchParams;
  const { profile, userId } = await getCurrentProfile();
  const isManager = profile?.role === "admin" || profile?.role === "sales_manager";

  const validView = (["today", "upcoming", "overdue", "completed"].includes(view) ? view : "today") as
    "today" | "upcoming" | "overdue" | "completed";

  const followUps = await getFollowUpsByView(validView, userId, isManager);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Follow-ups</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Stay on top of every commitment to a customer.</p>
      </div>

      <Tabs defaultValue={validView}>
        <TabsList>
          <TabsTrigger value="today" render={<a href="?view=today" />}>Today</TabsTrigger>
          <TabsTrigger value="upcoming" render={<a href="?view=upcoming" />}>Upcoming</TabsTrigger>
          <TabsTrigger value="overdue" render={<a href="?view=overdue" />}>Overdue</TabsTrigger>
          <TabsTrigger value="completed" render={<a href="?view=completed" />}>Completed</TabsTrigger>
        </TabsList>

        <TabsContent value={validView} className="mt-4 space-y-2.5">
          {followUps.length === 0 ? (
            <EmptyState icon={PhoneCall} title="No follow-ups scheduled" description="You're all caught up in this view." />
          ) : (
            followUps.map((f) => <FollowUpRow key={f.id} followUp={f} showComplete={validView !== "completed"} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
