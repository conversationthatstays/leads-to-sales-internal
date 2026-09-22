"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { globalSearch, type SearchResult } from "@/lib/actions/search";
import {
  Users, Building2, FileText, Target, Search, Plus, ListChecks,
} from "lucide-react";
import { useQuickAddStore } from "@/hooks/use-quick-add-store";

const TYPE_ICON = {
  lead: Users,
  customer: Building2,
  quotation: FileText,
  opportunity: Target,
} as const;

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const openQuickAdd = useQuickAddStore((s) => s.open);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        if (e.key === "/" && (e.target as HTMLElement)?.tagName === "INPUT") return;
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale results when query is cleared
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const r = await globalSearch(query);
        setResults(r);
      });
    }, 250);
  }, [query]);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-sm text-muted-foreground hover:bg-secondary transition-colors w-64"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Search leads, customers…</span>
        <kbd className="hidden lg:inline-flex items-center rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono">
          ⌘K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Global search" description="Search across the workspace">
        <CommandInput placeholder="Search leads, customers, quotations, opportunities…" value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandGroup heading="Quick actions">
            <CommandItem onSelect={() => { setOpen(false); openQuickAdd("lead"); }}>
              <Plus className="h-4 w-4" /> New Lead
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); openQuickAdd("task"); }}>
              <ListChecks className="h-4 w-4" /> New Task
            </CommandItem>
            <CommandItem onSelect={() => go("/pipeline")}>
              <Target className="h-4 w-4" /> Go to Pipeline
            </CommandItem>
            <CommandItem onSelect={() => go("/reports")}>
              <FileText className="h-4 w-4" /> Go to Reports
            </CommandItem>
          </CommandGroup>

          {query.trim().length >= 2 && (
            <CommandGroup heading={isPending ? "Searching…" : "Results"}>
              {results.length === 0 && !isPending && <CommandEmpty>No results found.</CommandEmpty>}
              {results.map((r) => {
                const Icon = TYPE_ICON[r.type];
                return (
                  <CommandItem key={`${r.type}-${r.id}`} onSelect={() => go(r.href)}>
                    <Icon className="h-4 w-4" />
                    <span>{r.title}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{r.subtitle}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
