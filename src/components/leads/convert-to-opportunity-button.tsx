"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { convertLeadToOpportunity } from "@/lib/actions/leads";
import { toast } from "sonner";
import { Target } from "lucide-react";

export function ConvertToOpportunityButton({ leadId }: { leadId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    startTransition(async () => {
      const result = await convertLeadToOpportunity(leadId);
      if (result.error) toast.error(result.error);
      else {
        toast.success("Converted to opportunity");
        router.push("/opportunities");
      }
    });
  }

  return (
    <Button variant="outline" size="sm" className="gap-1.5" onClick={handleClick} disabled={pending}>
      <Target className="h-3.5 w-3.5" /> {pending ? "Converting…" : "Convert to Opportunity"}
    </Button>
  );
}
