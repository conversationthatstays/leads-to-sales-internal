import { Badge } from "@/components/ui/badge";
import { PRIORITY_STYLES } from "@/lib/constants";
import type { LeadPriority } from "@/types/database";

export function PriorityBadge({ priority }: { priority: LeadPriority }) {
  const style = PRIORITY_STYLES[priority];
  return <Badge variant="outline" className={style.className}>{style.label}</Badge>;
}
