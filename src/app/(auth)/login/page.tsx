"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { signInAction, signUpAction, enterDemoAction, type AuthActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCardScene } from "@/components/auth/auth-card-scene";
import { AlertCircle, CheckCircle2, TrendingUp, Sparkles, Shield, Briefcase, UserCheck, ArrowRight } from "lucide-react";

const initialState: AuthActionState = {};

const DEMO_PERSONAS = [
  { id: "00000000-0000-0000-0000-000000000001", role: "Admin", name: "Demo Admin", desc: "Full CRM control & pipeline settings", icon: Shield, badge: "Full Access" },
  { id: "00000000-0000-0000-0000-000000000002", role: "Manager", name: "Meera Kapoor", desc: "Team performance & deal oversight", icon: Briefcase, badge: "Management" },
  { id: "00000000-0000-0000-0000-000000000003", role: "Executive", name: "Rahul Nair", desc: "Lead pipeline, tasks & quotes", icon: UserCheck, badge: "Field Sales" },
];

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState(signInAction, initialState);
  const [signUpState, signUpFormAction, signUpPending] = useActionState(signUpAction, initialState);
  const [demoPending, startDemoTransition] = useTransition();

  const state = mode === "signin" ? signInState : signUpState;

  const handleLaunchDemo = (userId?: string) => {
    startDemoTransition(async () => {
      await enterDemoAction(userId);
    });
  };

  return (
    <>
      <div className="flex w-full lg:w-[30rem] flex-col justify-center px-6 sm:px-12 py-10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="flex items-center gap-2 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">Pipeline OS</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "signin"
              ? "Sign in or explore the live interactive demo without credentials."
              : "New executives start as Sales Executive; ask an admin to change your role."}
          </p>

          {/* Demo Experience Box */}
          <div className="mt-5 rounded-xl border border-primary/25 bg-gradient-to-b from-primary/10 to-primary/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary font-medium text-xs">
                <Sparkles className="h-4 w-4 shrink-0 animate-pulse" />
                <span>Instant Demo Access (No Login Required)</span>
              </div>
              <span className="rounded-full bg-primary/15 text-primary text-[10px] font-semibold px-2 py-0.5">
                Ready to Test
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Explore all features including 3D funnel, lead kanban, quotes generator, and analytics with pre-loaded realistic data.
            </p>

            <div className="grid grid-cols-1 gap-2 pt-1">
              {DEMO_PERSONAS.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={demoPending}
                    onClick={() => handleLaunchDemo(p.id)}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border/80 bg-background/90 hover:bg-primary/10 hover:border-primary/40 transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold">{p.name}</span>
                          <span className="text-[10px] text-muted-foreground">({p.role})</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">{p.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={demoPending}
              onClick={() => handleLaunchDemo()}
              className="w-full gap-2 text-xs font-medium h-9 shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {demoPending ? "Loading Demo Workspace…" : "Launch Demo as Admin"}
            </Button>
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or sign in with account</span>
            </div>
          </div>

          {state?.error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}
          {state?.success && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{state.success}</span>
            </div>
          )}

          {mode === "signin" ? (
            <form action={signInFormAction} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="you@company.com" required autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input id="password" name="password" type="password" placeholder="••••••••" required autoComplete="current-password" />
              </div>
              <Button type="submit" variant="outline" className="w-full" disabled={signInPending}>
                {signInPending ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          ) : (
            <form action={signUpFormAction} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" name="full_name" placeholder="Priya Sharma" required autoComplete="name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" name="email" type="email" placeholder="you@company.com" required autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input id="signup-password" name="password" type="password" placeholder="At least 8 characters" required autoComplete="new-password" />
              </div>
              <Button type="submit" className="w-full" disabled={signUpPending}>
                {signUpPending ? "Creating account…" : "Create account"}
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {mode === "signin" ? "Need a permanent account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="font-medium text-primary hover:underline"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </motion.div>
      </div>

      <AuthCardScene />
    </>
  );
}

