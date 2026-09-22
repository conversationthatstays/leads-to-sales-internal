import { getCurrentProfile } from "@/lib/data/current-user";
import { getLeadSources, getPipelineStages, getProducts, getProfiles, getUnreadNotificationCount } from "@/lib/data/reference";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileBottomNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { QuickAddDialog } from "@/components/layout/quick-add-dialog";
import type { AppNotification } from "@/types/database";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId, email, profile } = await getCurrentProfile();
  const supabase = await createClient();

  const [sources, stages, products, profiles, unreadCount, notificationsRes] = await Promise.all([
    getLeadSources(),
    getPipelineStages(),
    getProducts(),
    getProfiles(),
    getUnreadNotificationCount(userId),
    supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const name = profile?.full_name ?? email.split("@")[0];
  const role = profile?.role ?? "sales_executive";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <SidebarNav unreadCount={unreadCount} />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          userId={userId}
          name={name}
          email={email}
          role={role}
          notifications={(notificationsRes.data as AppNotification[]) ?? []}
        />
        <main className="flex-1 overflow-y-auto scrollbar-thin pb-20 md:pb-0">{children}</main>
      </div>
      <MobileBottomNav />
      <QuickAddDialog sources={sources} stages={stages} products={products} profiles={profiles} />
    </div>
  );
}
