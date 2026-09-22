"use client";

import { useTransition } from "react";
import type { TaskItem } from "@/types/database";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { TASK_STATUS_STYLES } from "@/lib/constants";
import { formatDateTime, initials } from "@/lib/format";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

export function TaskRow({ task }: { task: TaskItem }) {
  const [pending, startTransition] = useTransition();
  const done = task.status === "completed";

  function toggle() {
    startTransition(async () => {
      await updateTaskStatus(task.id, done ? "todo" : "completed");
      toast.success(done ? "Task reopened" : "Task completed");
    });
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
      <Checkbox checked={done} onCheckedChange={toggle} disabled={pending} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${done ? "line-through text-muted-foreground" : ""}`}>{task.title}</p>
        {task.notes && <p className="text-xs text-muted-foreground truncate">{task.notes}</p>}
      </div>
      <PriorityBadge priority={task.priority} />
      <Badge variant="outline" className={TASK_STATUS_STYLES[task.status].className}>{TASK_STATUS_STYLES[task.status].label}</Badge>
      {task.assignee && (
        <Avatar className="h-6 w-6 shrink-0"><AvatarFallback className="text-[10px]">{initials(task.assignee.full_name)}</AvatarFallback></Avatar>
      )}
      <span className="text-xs text-muted-foreground shrink-0 w-28 text-right">{formatDateTime(task.due_date)}</span>
    </div>
  );
}
