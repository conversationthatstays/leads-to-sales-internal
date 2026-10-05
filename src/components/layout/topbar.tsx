import { CommandMenu } from "@/components/layout/command-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { UserMenu } from "@/components/layout/user-menu";
import { QuickAddTrigger } from "@/components/layout/quick-add-trigger";
import { LiveSimulator } from "@/components/shared/live-simulator";
import type { AppNotification, AppRole } from "@/types/database";

export function Topbar({
  userId, name, email, role, notifications,
}: {
  userId: string;
  name: string;
  email: string;
  role: AppRole;
  notifications: AppNotification[];
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 glass-surface px-4 sm:px-6 shrink-0">
      <CommandMenu />
      <div className="flex-1" />
      <LiveSimulator />
      <QuickAddTrigger />
      <ThemeToggle />
      <NotificationsMenu userId={userId} initial={notifications} />
      <div className="h-6 w-px bg-border mx-1" />
      <UserMenu name={name} email={email} role={role} />
    </header>
  );
}
