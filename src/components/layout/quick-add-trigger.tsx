"use client";

import { Plus, Users, Building2, ListChecks, Target, FileText } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useQuickAddStore } from "@/hooks/use-quick-add-store";
import { useRouter } from "next/navigation";

export function QuickAddTrigger() {
  const open = useQuickAddStore((s) => s.open);
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="sm" className="gap-1.5" />}>
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Quick Add</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={() => open("lead")}><Users className="h-4 w-4" /> New Lead</DropdownMenuItem>
        <DropdownMenuItem onClick={() => open("customer")}><Building2 className="h-4 w-4" /> New Customer</DropdownMenuItem>
        <DropdownMenuItem onClick={() => open("task")}><ListChecks className="h-4 w-4" /> New Task</DropdownMenuItem>
        <DropdownMenuItem onClick={() => open("opportunity")}><Target className="h-4 w-4" /> New Opportunity</DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/quotations/new")}><FileText className="h-4 w-4" /> New Quotation</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
