import { DEMO_MODE } from "@/lib/demo/mode";
import { Sparkles } from "lucide-react";

export function DemoModeBanner() {
  if (!DEMO_MODE) return null;

  return (
    <div className="flex items-center justify-center gap-2 bg-primary/10 px-4 py-1.5 text-xs text-primary border-b border-primary/20">
      <Sparkles className="h-3 w-3" />
      <span>
        Demo Mode — exploring with in-memory sample data, no Supabase required. Changes reset when the server restarts.
      </span>
    </div>
  );
}
