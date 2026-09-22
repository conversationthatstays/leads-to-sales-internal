import type { AppRole, LeadPriority, FollowUpStatus, QuotationStatus, TaskStatus, NotificationType } from "@/types/database";

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  sales_manager: "Sales Manager",
  sales_executive: "Sales Executive",
};

export const PRIORITY_STYLES: Record<LeadPriority, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-muted text-muted-foreground border-transparent" },
  medium: { label: "Medium", className: "bg-accent text-accent-foreground border-transparent" },
  high: { label: "High", className: "bg-warning/15 text-warning-foreground border-warning/30 dark:text-warning" },
  urgent: { label: "Urgent", className: "bg-danger/15 text-danger border-danger/30" },
};

export const FOLLOW_UP_STATUS_STYLES: Record<FollowUpStatus, { label: string; className: string }> = {
  scheduled: { label: "Scheduled", className: "bg-accent text-accent-foreground" },
  completed: { label: "Completed", className: "bg-success/15 text-success" },
  missed: { label: "Overdue", className: "bg-danger/15 text-danger" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
};

export const QUOTATION_STATUS_STYLES: Record<QuotationStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted text-muted-foreground" },
  sent: { label: "Sent", className: "bg-accent text-accent-foreground" },
  viewed: { label: "Viewed", className: "bg-chart-4/15 text-chart-4" },
  accepted: { label: "Accepted", className: "bg-success/15 text-success" },
  rejected: { label: "Rejected", className: "bg-danger/15 text-danger" },
  expired: { label: "Expired", className: "bg-warning/15 text-warning" },
};

export const TASK_STATUS_STYLES: Record<TaskStatus, { label: string; className: string }> = {
  todo: { label: "To Do", className: "bg-muted text-muted-foreground" },
  in_progress: { label: "In Progress", className: "bg-accent text-accent-foreground" },
  completed: { label: "Completed", className: "bg-success/15 text-success" },
  overdue: { label: "Overdue", className: "bg-danger/15 text-danger" },
};

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  lead_assigned: "New Lead Assigned",
  lead_reassigned: "Lead Reassigned",
  follow_up_due: "Follow-up Due",
  follow_up_overdue: "Follow-up Overdue",
  high_value_lead: "High-Value Lead",
  quotation_expiring: "Quotation Expiring",
  opportunity_closing_soon: "Opportunity Closing Soon",
  deal_won: "Deal Won",
  deal_lost: "Deal Lost",
  task_assigned: "New Task Assigned",
};

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/leads", label: "Leads", icon: "Users" },
  { href: "/pipeline", label: "Pipeline", icon: "Kanban" },
  { href: "/follow-ups", label: "Follow-ups", icon: "PhoneCall" },
  { href: "/opportunities", label: "Opportunities", icon: "Target" },
  { href: "/quotations", label: "Quotations", icon: "FileText" },
  { href: "/customers", label: "Customers", icon: "Building2" },
  { href: "/tasks", label: "Tasks", icon: "ListChecks" },
  { href: "/reports", label: "Reports", icon: "BarChart3" },
  { href: "/team", label: "Team", icon: "UsersRound" },
  { href: "/notifications", label: "Notifications", icon: "Bell" },
  { href: "/settings", label: "Settings", icon: "Settings" },
] as const;
