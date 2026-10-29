import { getCurrentProfile } from "@/lib/data/current-user";
import {
  getLeadSources, getPipelineStages, getProducts, getProfiles, getUnreadNotificationCount, getRecentNotifications,
} from "@/lib/data/reference";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileBottomNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { DemoModeBanner } from "@/components/layout/demo-mode-banner";
import { QuickAddDialog } from "@/components/layout/quick-add-dialog";
import { AmbientCanvas } from "@/components/3d/ambient-canvas";
import { isDemoSession } from "@/lib/demo/mode";
import type { AppNotification } from "@/types/database";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId, email, profile } = await getCurrentProfile();
  const isDemo = await isDemoSession();

  const [sources, stages, products, profiles, unreadCount, recentNotifications] = await Promise.all([
    getLeadSources(),
    getPipelineStages(),
    getProducts(),
    getProfiles(),
    getUnreadNotificationCount(userId),
    getRecentNotifications(userId, 20),
  ]);

  const name = profile?.full_name ?? email.split("@")[0];
  const role = profile?.role ?? "sales_executive";

  return (
    <div className="relative flex h-screen overflow-hidden bg-background">
      <AmbientCanvas />
      <SidebarNav unreadCount={unreadCount} />
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        {isDemo && <DemoModeBanner currentUserId={userId} isDemo={true} />}
        <Topbar
          userId={userId}
          name={name}
          email={email}
          role={role}
          notifications={(recentNotifications as AppNotification[]) ?? []}
        />

        <main className="flex-1 overflow-y-auto scrollbar-thin pb-20 md:pb-0">{children}</main>
      </div>
      <MobileBottomNav />
      <QuickAddDialog sources={sources} stages={stages} products={products} profiles={profiles} />
    </div>
  );
}
