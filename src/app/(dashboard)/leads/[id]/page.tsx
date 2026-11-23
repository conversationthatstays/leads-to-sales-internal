import { notFound } from "next/navigation";
import Link from "next/link";
import { getLeadById, getLeadActivities, getLeadNotes } from "@/lib/data/leads";
import { getPipelineStages, getProfiles, getLeadSources, getProducts } from "@/lib/data/reference";
import { getCurrentProfile } from "@/lib/data/current-user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { StageSelect } from "@/components/leads/stage-select";
import { ReassignDialog } from "@/components/leads/reassign-dialog";
import { ScheduleFollowUpDialog } from "@/components/leads/schedule-followup-dialog";
import { LeadNotesPanel } from "@/components/leads/lead-notes-panel";
import { ActivityTimeline } from "@/components/leads/activity-timeline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lostCategoryLabel } from "@/lib/constants";
import { formatDate, formatDateTime, formatInrFull, initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Phone, Mail, MapPin, Building2, Briefcase } from "lucide-react";
import { ConvertToOpportunityButton } from "@/components/leads/convert-to-opportunity-button";
import { EditLeadDialog } from "@/components/leads/edit-lead-dialog";
import { DeleteLeadDialog } from "@/components/leads/delete-lead-dialog";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lead, activities, notes, stages, profiles, sources, products, { userId, profile }] = await Promise.all([
    getLeadById(id),
    getLeadActivities(id),
    getLeadNotes(id),
    getPipelineStages(),
    getProfiles(),
    getLeadSources(),
    getProducts(),
    getCurrentProfile(),
  ]);

  if (!lead) notFound();

  const isAdmin = profile?.role === "admin";

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 space-y-5">
      <Link href="/leads" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to leads
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight">{lead.customer_name}</h1>
            <PriorityBadge priority={lead.priority} />
            {lead.status !== "open" && (
              <Badge variant="outline" className={lead.status === "won" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}>
                {lead.status === "won" ? "Won" : lead.status === "lost" ? "Lost" : "Archived"}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {lead.lead_code} · {lead.company_name ?? "No company"} · Created {formatDate(lead.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StageSelect leadId={lead.id} currentStageId={lead.stage_id} stages={stages} />
          <ReassignDialog leadId={lead.id} profiles={profiles} />
          <ScheduleFollowUpDialog leadId={lead.id} ownerId={lead.assigned_to ?? userId} defaultPriority={lead.priority} />
          <ConvertToOpportunityButton leadId={lead.id} />
          <EditLeadDialog lead={lead} sources={sources} products={products} profiles={profiles} />
          {isAdmin && (
            <DeleteLeadDialog
              leadId={lead.id}
              leadName={lead.customer_name}
              leadCode={lead.lead_code}
              redirectOnDelete={true}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4">
              <Card>
                <CardHeader><CardTitle className="text-base">Deal Information</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <InfoField label="Estimated deal value" value={formatInrFull(lead.estimated_deal_value)} />
                  <InfoField label="Budget" value={formatInrFull(lead.budget)} />
                  <InfoField label="Probability" value={`${lead.probability}%`} />
                  <InfoField label="Lead score" value={`${lead.lead_score} / 100`} />
                  <InfoField label="Expected closing" value={formatDate(lead.expected_closing_date)} />
                  <InfoField label="Source" value={lead.source?.name ?? "—"} />
                  <InfoField
                    label="Product / Service"
                    value={
                      lead.custom_product_name
                        ? `${lead.custom_product_name} (Custom)`
                        : lead.product?.name ?? "—"
                    }
                  />
                  <InfoField label="Next follow-up" value={formatDateTime(lead.next_follow_up_at)} />
                </CardContent>
              </Card>

              <Card className="mt-4">
                <CardHeader><CardTitle className="text-base">Requirement</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lead.requirement || "No requirement details captured."}</p>
                </CardContent>
              </Card>

              {lead.status === "lost" && (
                <Card className="mt-4 border-danger/30">
                  <CardHeader><CardTitle className="text-base text-danger">Lost Deal Details</CardTitle></CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <InfoField label="Lost category" value={lostCategoryLabel(lead.lost_category)} />
                    <InfoField label="Lost reason" value={lead.lost_reason ?? "—"} />
                    <InfoField label="Competitor" value={lead.lost_competitor ?? "—"} />
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="activity" className="mt-4">
              <Card><CardContent className="pt-5"><ActivityTimeline activities={activities} /></CardContent></Card>
            </TabsContent>

            <TabsContent value="notes" className="mt-4">
              <Card><CardContent className="pt-5"><LeadNotesPanel leadId={lead.id} notes={notes} /></CardContent></Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ContactRow icon={Phone} value={lead.phone} href={lead.phone ? `tel:${lead.phone}` : undefined} />
              <ContactRow icon={Mail} value={lead.email} href={lead.email ? `mailto:${lead.email}` : undefined} />
              <ContactRow icon={MapPin} value={lead.location} />
              <ContactRow icon={Building2} value={lead.company_name} />
              <ContactRow icon={Briefcase} value={lead.designation} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Owner</CardTitle></CardHeader>
            <CardContent>
              {lead.assigned_profile ? (
                <div className="flex items-center gap-2.5">
                  <Avatar className="h-9 w-9"><AvatarFallback>{initials(lead.assigned_profile.full_name)}</AvatarFallback></Avatar>
                  <div>
                    <p className="text-sm font-medium">{lead.assigned_profile.full_name}</p>
                    <p className="text-xs text-muted-foreground">Salesperson</p>
                  </div>
                </div>
              ) : <p className="text-sm text-muted-foreground">Unassigned</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium mt-0.5">{value}</p>
    </div>
  );
}

function ContactRow({ icon: Icon, value, href }: { icon: typeof Phone; value: string | null | undefined; href?: string }) {
  if (!value) return null;
  const content = (
    <span className="flex items-center gap-2.5">
      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <span className="truncate">{value}</span>
    </span>
  );
  return href ? <a href={href} className="block hover:text-primary transition-colors">{content}</a> : <div>{content}</div>;
}
