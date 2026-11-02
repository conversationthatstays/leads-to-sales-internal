"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { globalSearch, type SearchResult } from "@/lib/actions/search";
import {
  Users, Building2, FileText, Target, Search, Plus, ListChecks, Loader2, ArrowRight
} from "lucide-react";
import { useQuickAddStore } from "@/hooks/use-quick-add-store";

const TYPE_ICON = {
  lead: Users,
  customer: Building2,
  quotation: FileText,
  opportunity: Target,
} as const;

const TYPE_LABEL = {
  lead: "Lead",
  customer: "Customer",
  quotation: "Quotation",
  opportunity: "Opportunity",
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
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        try {
          const r = await globalSearch(q);
          setResults(r);
        } catch (err) {
          console.error("Search failed:", err);
          setResults([]);
        }
      });
    }, 200);
  }, [query]);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const hasQuery = query.trim().length >= 2;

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

      <CommandDialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) {
            setQuery("");
            setResults([]);
          }
        }}
        title="Global search"
        description="Search across leads, customers, quotations, and pipeline"
        shouldFilter={false}
      >
        <CommandInput
          placeholder="Search name, company, email, phone, quote number…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {isPending && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Searching workspace…</span>
            </div>
          )}

          {!hasQuery && (
            <CommandGroup heading="Quick actions">
              <CommandItem onSelect={() => { setOpen(false); openQuickAdd("lead"); }}>
                <Plus className="h-4 w-4 text-primary" /> New Lead
              </CommandItem>
              <CommandItem onSelect={() => { setOpen(false); openQuickAdd("task"); }}>
                <ListChecks className="h-4 w-4 text-emerald-500" /> New Task
              </CommandItem>
              <CommandItem onSelect={() => go("/leads")}>
                <Users className="h-4 w-4" /> Go to Leads
              </CommandItem>
              <CommandItem onSelect={() => go("/pipeline")}>
                <Target className="h-4 w-4 text-amber-500" /> Go to Pipeline
              </CommandItem>
              <CommandItem onSelect={() => go("/customers")}>
                <Building2 className="h-4 w-4 text-purple-500" /> Go to Customers
              </CommandItem>
              <CommandItem onSelect={() => go("/quotations")}>
                <FileText className="h-4 w-4 text-blue-500" /> Go to Quotations
              </CommandItem>
            </CommandGroup>
          )}

          {hasQuery && !isPending && results.length === 0 && (
            <CommandEmpty>No records found matching &ldquo;{query}&rdquo;.</CommandEmpty>
          )}

          {hasQuery && results.length > 0 && (
            <CommandGroup heading={`Search Results (${results.length})`}>
              {results.map((r) => {
                const Icon = TYPE_ICON[r.type] ?? Search;
                return (
                  <CommandItem
                    key={`${r.type}-${r.id}`}
                    onSelect={() => go(r.href)}
                    className="flex items-center justify-between py-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm truncate">{r.title}</span>
                          <span className="inline-flex items-center rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground uppercase tracking-wider">
                            {TYPE_LABEL[r.type]}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{r.subtitle}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 ml-2 opacity-50" />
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
