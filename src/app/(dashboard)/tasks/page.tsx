import { getTasks } from "@/lib/data/tasks";
import { getCurrentProfile } from "@/lib/data/current-user";
import { TaskRow } from "@/components/tasks/task-row";
import { EmptyState } from "@/components/shared/empty-state";
import { ListChecks } from "lucide-react";
import type { TaskItem } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const { profile, userId } = await getCurrentProfile();
  const isManager = profile?.role === "admin" || profile?.role === "sales_manager";
  const tasks = await getTasks(userId, isManager);

  const groups = {
    overdue: tasks.filter((t) => t.status === "overdue"),
    todo: tasks.filter((t) => t.status === "todo"),
    in_progress: tasks.filter((t) => t.status === "in_progress"),
    completed: tasks.filter((t) => t.status === "completed"),
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{tasks.length} tasks tracked</p>
      </div>

      {tasks.length === 0 ? (
        <EmptyState icon={ListChecks} title="No tasks yet" description="Tasks linked to leads and customers will show up here." />
      ) : (
        <>
          {groups.overdue.length > 0 && <TaskGroup title="Overdue" tasks={groups.overdue} />}
          <TaskGroup title="To Do" tasks={groups.todo} />
          <TaskGroup title="In Progress" tasks={groups.in_progress} />
          <TaskGroup title="Completed" tasks={groups.completed} />
        </>
      )}
    </div>
  );
}

function TaskGroup({ title, tasks }: { title: string; tasks: TaskItem[] }) {
  if (tasks.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <h2 className="text-sm font-medium text-muted-foreground">{title} <span className="text-xs">({tasks.length})</span></h2>
      <div className="space-y-2">
        {tasks.map((t) => <TaskRow key={t.id} task={t} />)}
      </div>
    </div>
  );
}
