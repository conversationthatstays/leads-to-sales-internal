"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, X, Download } from "lucide-react";
import type { LeadSource, PipelineStage, Profile } from "@/types/database";

export function LeadsToolbar({
  sources, stages, profiles,
}: { sources: LeadSource[]; stages: PipelineStage[]; profiles: Profile[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [, startTransition] = useTransition();

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      params.delete("page");
      startTransition(() => router.push(`${pathname}?${params.toString()}`));
    },
    [router, pathname, searchParams]
  );

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParam("q", search || null);
  }

  const hasFilters = ["stage", "priority", "source", "assignee"].some((k) => searchParams.get(k));

  function clearAll() {
    setSearch("");
    startTransition(() => router.push(pathname));
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, phone, email…"
            className="pl-8"
          />
        </div>
        <Button type="submit" variant="secondary" size="sm">Search</Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={searchParams.get("stage") ?? "all"} onValueChange={(v) => updateParam("stage", v === "all" ? null : v)}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Stage" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {stages.map((s) => <SelectItem key={s.id} value={s.key}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={searchParams.get("priority") ?? "all"} onValueChange={(v) => updateParam("priority", v === "all" ? null : v)}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priority</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>

        <Select value={searchParams.get("source") ?? "all"} onValueChange={(v) => updateParam("source", v === "all" ? null : v)}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {sources.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={searchParams.get("assignee") ?? "all"} onValueChange={(v) => updateParam("assignee", v === "all" ? null : v)}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Salesperson" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="gap-1 text-muted-foreground">
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}

        <Button variant="outline" size="sm" className="ml-auto gap-1.5">
          <Download className="h-3.5 w-3.5" /> Export
        </Button>
      </div>
    </div>
  );
}
