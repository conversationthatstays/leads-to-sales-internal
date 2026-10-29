"use client";

import { useActionState, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { signInAction, type AuthActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCardScene } from "@/components/auth/auth-card-scene";
import { AlertCircle, CheckCircle2, TrendingUp, Eye, EyeOff, Lock, Mail, Shield, UserCheck, Briefcase } from "lucide-react";

const initialState: AuthActionState = {};

const PROFILES = [
  {
    role: "Admin",
    title: "System Admin",
    email: "admin@pipelineos.app",
    password: "admin123",
    icon: Shield,
    badge: "Full Control",
    color: "bg-primary/10 text-primary border-primary/30",
  },
  {
    role: "Sales Manager",
    title: "Meera Kapoor",
    email: "meera@pipelineos.app",
    password: "manager123",
    icon: Briefcase,
    badge: "Team Lead",
    color: "bg-blue-500/10 text-blue-500 border-blue-500/30",
  },
  {
    role: "Sales Executive",
    title: "Rahul Nair",
    email: "rahul@pipelineos.app",
    password: "exec123",
    icon: UserCheck,
    badge: "Field Sales",
    color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30",
  },
];

function LoginFormContent() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") ?? "/dashboard";

  const [selectedProfile, setSelectedProfile] = useState<string>("admin@pipelineos.app");
  const [email, setEmail] = useState<string>("admin@pipelineos.app");
  const [password, setPassword] = useState<string>("admin123");
  const [showPassword, setShowPassword] = useState(false);
  const [signInState, signInFormAction, signInPending] = useActionState(signInAction, initialState);

  function handleSelectProfile(p: typeof PROFILES[number]) {
    setSelectedProfile(p.email);
    setEmail(p.email);
    setPassword(p.password);
  }

  return (
    <>
      <div className="flex w-full lg:w-[34rem] flex-col justify-center px-6 sm:px-12 py-10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">Pipeline OS</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in with your profile credentials to access your sales workspace.
          </p>

          {/* Quick Select Profile Pills */}
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Select Profile Role:</span>
              <span className="text-[11px] text-muted-foreground">Click to prefill</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PROFILES.map((p) => {
                const Icon = p.icon;
                const isSelected = selectedProfile === p.email;
                return (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => handleSelectProfile(p)}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-xs transition-all text-center ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-xs font-semibold text-foreground ring-1 ring-primary/30"
                        : "border-border/60 bg-secondary/30 hover:bg-secondary/70 text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 mb-1 text-primary" />
                    <span className="text-[11px] font-medium truncate w-full">{p.role}</span>
                    <span className="text-[10px] text-muted-foreground font-mono truncate w-full mt-0.5">
                      {p.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            {signInState?.error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{signInState.error}</span>
              </div>
            )}
            {signInState?.success && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{signInState.success}</span>
              </div>
            )}

            <form action={signInFormAction} className="space-y-4">
              <input type="hidden" name="redirect" value={redirectUrl} />

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSelectedProfile("");
                    }}
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                    className="pr-10"
                  />
                  <Mail className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className="pr-10 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground select-none">
                  <input
                    type="checkbox"
                    name="remember"
                    defaultChecked
                    className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/20 accent-primary"
                  />
                  <span>Remember session</span>
                </label>
              </div>

              <Button
                type="submit"
                variant="default"
                className="w-full gap-2 mt-2 h-10 shadow-sm font-medium"
                disabled={signInPending}
              >
                <Lock className="h-4 w-4" />
                {signInPending ? "Authenticating…" : "Sign In to Workspace"}
              </Button>
            </form>
          </div>

          <div className="mt-6 rounded-lg border border-border/60 bg-secondary/30 p-3.5 text-center space-y-1.5">
            <p className="text-xs font-medium text-foreground">
              Configured Profiles & Credentials
            </p>
            <div className="text-[11px] text-muted-foreground space-y-1 font-mono">
              <div>Admin: <span className="text-primary">admin@pipelineos.app</span> / <span className="text-primary">admin123</span></div>
              <div>Manager: <span className="text-primary">meera@pipelineos.app</span> / <span className="text-primary">manager123</span></div>
              <div>Executive: <span className="text-primary">rahul@pipelineos.app</span> / <span className="text-primary">exec123</span></div>
            </div>
            <p className="text-[11px] text-muted-foreground pt-1">
              Custom team members added in Settings can log in with their assigned corporate email.
            </p>
          </div>
        </motion.div>
      </div>

      <AuthCardScene />
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex w-full lg:w-[34rem] flex-col justify-center px-6 py-10" />}>
      <LoginFormContent />
    </Suspense>
  );
}

