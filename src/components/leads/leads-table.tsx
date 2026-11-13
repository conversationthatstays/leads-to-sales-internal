"use client";

import Link from "next/link";
import type { Lead, LeadSource, Product, Profile } from "@/types/database";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatInrCompact, formatDate, initials } from "@/lib/format";
import { Users, Pencil, Trash2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { EditLeadDialog } from "@/components/leads/edit-lead-dialog";
import { DeleteLeadDialog } from "@/components/leads/delete-lead-dialog";

interface LeadsTableProps {
  leads: Lead[];
  sources?: LeadSource[];
  products?: Product[];
  profiles?: Profile[];
  isAdmin?: boolean;
}

export function LeadsTable({
  leads,
  sources = [],
  products = [],
  profiles = [],
  isAdmin = false,
}: LeadsTableProps) {
  if (leads.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No leads yet"
        description="Add your first lead to start tracking it through the pipeline."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-left text-xs text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">Lead</th>
            <th className="px-4 py-2.5 font-medium">Stage</th>
            <th className="px-4 py-2.5 font-medium">Priority</th>
            <th className="px-4 py-2.5 font-medium">Value</th>
            <th className="px-4 py-2.5 font-medium">Score</th>
            <th className="px-4 py-2.5 font-medium">Owner</th>
            <th className="px-4 py-2.5 font-medium">Next follow-up</th>
            <th className="px-4 py-2.5 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => {
            const overdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date() && lead.status === "open";
            return (
              <tr key={lead.id} className="border-b border-border/70 last:border-0 hover:bg-secondary/40 transition-colors">
                <td className="px-4 py-3">
                  <Link href={`/leads/${lead.id}`} className="block">
                    <p className="font-medium text-foreground hover:text-primary transition-colors">{lead.customer_name}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-xs">
                      {lead.company_name ?? "—"}
                      {(lead.custom_product_name || lead.product?.name) && (
                        <span> · {lead.custom_product_name ?? lead.product?.name}</span>
                      )}
                    </p>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline" style={{ borderColor: lead.stage?.color, color: lead.stage?.color }}>
                    {lead.stage?.label ?? "—"}
                  </Badge>
                </td>
                <td className="px-4 py-3"><PriorityBadge priority={lead.priority} /></td>
                <td className="px-4 py-3 font-medium tabular-nums">{formatInrCompact(lead.estimated_deal_value ?? 0)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 w-24">
                    <Progress value={lead.lead_score} className="h-1.5" />
                    <span className="text-xs text-muted-foreground w-7 tabular-nums">{lead.lead_score}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {lead.assigned_profile ? (
                    <div className="flex items-center gap-1.5">
                      <Avatar className="h-6 w-6"><AvatarFallback className="text-[10px]">{initials(lead.assigned_profile.full_name)}</AvatarFallback></Avatar>
                      <span className="text-xs">{lead.assigned_profile.full_name}</span>
                    </div>
                  ) : <span className="text-xs text-muted-foreground">Unassigned</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={overdue ? "text-danger font-medium text-xs" : "text-xs text-muted-foreground"}>
                    {formatDate(lead.next_follow_up_at)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <EditLeadDialog
                      lead={lead}
                      sources={sources}
                      products={products}
                      profiles={profiles}
                      trigger={
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          title="Edit Lead"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                      }
                    />

                    {isAdmin && (
                      <DeleteLeadDialog
                        leadId={lead.id}
                        leadName={lead.customer_name}
                        leadCode={lead.lead_code}
                        trigger={
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs gap-1 text-danger/80 hover:text-danger hover:bg-danger/10"
                            title="Delete Lead (Admin Only)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </Button>
                        }
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
