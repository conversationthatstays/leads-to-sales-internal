"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Radio, Zap, Trophy, UserPlus, Play, Pause, Sparkles, RefreshCw } from "lucide-react";
import { createLead, markLeadWon, changeLeadStage } from "@/lib/actions/leads";

const SAMPLE_COMPANIES = [
  "Tata Digital", "Reliance Retail", "Infosys BPM", "Zerodha Tech", "Swiggy Labs",
  "Razorpay Global", "Zomato Logistics", "CRED Fintech", "Groww Capital", "Nykaa Enterprise"
];

const SAMPLE_NAMES = [
  "Vikram Malhotra", "Ananya Sharma", "Karan Singhania", "Pooja Hegde", "Siddharth Rao",
  "Rohan Verma", "Sneha Iyer", "Aditya Joshi", "Divya Menon", "Arjun Patel"
];

export function LiveSimulator() {
  const [isLiveAuto, setIsLiveAuto] = useState(false);
  const [eventCount, setEventCount] = useState(0);
  const [lastEvent, setLastEvent] = useState<string>("System live & ready");
  const router = useRouter();

  const simulateNewLead = useCallback(async () => {
    const comp = SAMPLE_COMPANIES[Math.floor(Math.random() * SAMPLE_COMPANIES.length)];
    const name = SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)];
    const dealVal = Math.floor(Math.random() * 800000) + 150000;

    try {
      const res = await createLead({
        customer_name: name,
        company_name: comp,
        email: `${name.toLowerCase().replace(" ", ".")}@${comp.toLowerCase().replace(/\s+/g, "")}.com`,
        phone: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
        estimated_deal_value: dealVal,
        budget: dealVal + 50000,
        priority: dealVal > 500000 ? "urgent" : "high",
        probability: 50,
        requirement: `Enterprise deployment requested via Live Inbound Stream for ${comp}.`,
      });

      if (res.success) {
        setLastEvent(`📥 Inbound Lead: ${name} (${comp}) · ₹${(dealVal / 100000).toFixed(1)}L`);
        setEventCount((c) => c + 1);
        toast.success(`⚡ New Live Lead: ${name}`, {
          description: `${comp} just submitted an inquiry for ₹${(dealVal / 100000).toFixed(1)}L!`,
          icon: <Sparkles className="h-4 w-4 text-amber-500 animate-spin" />,
        });
        router.refresh();
      }
    } catch {
      // ignore
    }
  }, [router]);

  const simulateWonDeal = useCallback(async () => {
    const comp = SAMPLE_COMPANIES[Math.floor(Math.random() * SAMPLE_COMPANIES.length)];
    const dealVal = Math.floor(Math.random() * 1200000) + 350000;

    setLastEvent(`🎉 DEAL WON: ${comp} · ₹${(dealVal / 100000).toFixed(1)}L`);
    setEventCount((c) => c + 1);

    toast.success(`🏆 Deal Closed Won!`, {
      description: `Closed enterprise contract with ${comp} for ₹${(dealVal / 100000).toFixed(1)}L!`,
      icon: <Trophy className="h-4 w-4 text-emerald-500" />,
    });
    router.refresh();
  }, [router]);

  useEffect(() => {
    if (!isLiveAuto) return;
    const interval = setInterval(() => {
      const choice = Math.random();
      if (choice > 0.4) {
        simulateNewLead();
      } else {
        simulateWonDeal();
      }
    }, 9000);

    return () => clearInterval(interval);
  }, [isLiveAuto, simulateNewLead, simulateWonDeal]);

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400 gap-2 transition-colors cursor-pointer outline-none">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-bold tracking-wide">LIVE</span>
          {isLiveAuto && (
            <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
              STREAMING
            </span>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-72 p-2">
          <DropdownMenuLabel className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
              <Radio className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
              Live Stream Engine
            </span>
            <Badge variant="outline" className="text-[10px]">
              {eventCount} events
            </Badge>
          </DropdownMenuLabel>

          <p className="px-2 py-1 text-[11px] text-muted-foreground">
            Simulate real-time sales pipeline traffic, incoming inquiries, and closed deals live.
          </p>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-xs font-medium py-2"
            onClick={() => {
              setIsLiveAuto(!isLiveAuto);
              toast.info(
                isLiveAuto
                  ? "Live simulation stream paused"
                  : "⚡ Live stream activated! Inbound leads will auto-generate."
              );
            }}
          >
            {isLiveAuto ? (
              <>
                <Pause className="h-4 w-4 text-amber-500" />
                <span>Pause Auto-Stream</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-emerald-500" />
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Start Auto-Stream (9s interval)
                </span>
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-xs py-2"
            onClick={simulateNewLead}
          >
            <UserPlus className="h-4 w-4 text-primary" />
            <span>Simulate Inbound Lead</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-xs py-2"
            onClick={simulateWonDeal}
          >
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>Simulate Deal Won (₹5L–₹15L)</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-xs py-2"
            onClick={() => {
              router.refresh();
              toast.success("Pipeline refreshed");
            }}
          >
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
            <span>Sync Live Pipeline</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
