import { getCurrentProfile } from "@/lib/data/current-user";
import { getLeadSources, getPipelineStages, getProducts, getProfiles } from "@/lib/data/reference";
import { getAuditLogs } from "@/lib/data/audit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/settings/profile-form";
import { UsersTable } from "@/components/settings/users-table";
import { GroupsManager } from "@/components/settings/groups-manager";
import { getGroups } from "@/lib/data/groups";
import { SimpleListManager } from "@/components/settings/simple-list-manager";
import { createLeadSource } from "@/lib/actions/settings";
import { formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/shared/empty-state";
import { History } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile, email } = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  const [sources, stages, products, users, auditLogs, groups] = await Promise.all([
    getLeadSources(),
    getPipelineStages(),
    getProducts(),
    isAdmin ? getProfiles() : Promise.resolve([]),
    isAdmin ? getAuditLogs(50) : Promise.resolve([]),
    isAdmin ? getGroups() : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your profile, team and pipeline configuration.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="profile">My Profile</TabsTrigger>
          {isAdmin && <TabsTrigger value="users">Users &amp; Roles</TabsTrigger>}
          {isAdmin && <TabsTrigger value="groups">Groups</TabsTrigger>}
          <TabsTrigger value="pipeline">Pipeline Stages</TabsTrigger>
          <TabsTrigger value="sources">Lead Sources</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          {isAdmin && <TabsTrigger value="audit">Audit Log</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Card><CardHeader><CardTitle className="text-base">Profile</CardTitle></CardHeader>
            <CardContent><ProfileForm fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} email={email} /></CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="users" className="mt-4">
            <Card><CardHeader><CardTitle className="text-base">Team Members</CardTitle></CardHeader>
              <CardContent><UsersTable users={users} /></CardContent>
            </Card>
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="groups" className="mt-4">
            <Card><CardHeader><CardTitle className="text-base">Groups</CardTitle></CardHeader>
              <CardContent><GroupsManager groups={groups} users={users} /></CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="pipeline" className="mt-4">
          <Card><CardHeader><CardTitle className="text-base">Pipeline Stages</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {stages.map((s) => (
                <Badge key={s.id} variant="outline" style={{ borderColor: s.color, color: s.color }}>{s.position}. {s.label}</Badge>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="mt-4">
          <Card><CardHeader><CardTitle className="text-base">Lead Sources</CardTitle></CardHeader>
            <CardContent>
              <SimpleListManager
                items={sources.map((s) => ({ id: s.id, label: s.name }))}
                onAdd={createLeadSource}
                placeholder="e.g. Trade Show"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Products &amp; Services ({products.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Array.from(
                products.reduce((acc, p) => {
                  const cat = p.category || "Other / Custom Product or Service";
                  if (!acc.has(cat)) acc.set(cat, []);
                  acc.get(cat)!.push(p);
                  return acc;
                }, new Map<string, typeof products>()).entries()
              ).map(([category, items]) => (
                <div key={category} className="space-y-2">
                  <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                    {category} ({items.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((p) => (
                      <Badge key={p.id} variant="secondary" className="text-xs font-normal">
                        {p.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="audit" className="mt-4">
            <Card><CardHeader><CardTitle className="text-base">Audit Log</CardTitle></CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <EmptyState icon={History} title="No audit events yet" />
                ) : (
                  <div className="space-y-2">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0">
                        <span>
                          <span className="font-medium">{log.actor?.full_name ?? "System"}</span>{" "}
                          <span className="text-muted-foreground">{log.action.replace(/_/g, " ")} · {log.entity_type}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDateTime(log.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
