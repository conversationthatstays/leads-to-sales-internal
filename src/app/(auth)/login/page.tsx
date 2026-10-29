"use client";

import { useActionState, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { signInAction, enterDemoAction, type AuthActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCardScene } from "@/components/auth/auth-card-scene";
import { AlertCircle, CheckCircle2, TrendingUp, Eye, EyeOff, Lock, Mail, ArrowRight, Sparkles } from "lucide-react";

const initialState: AuthActionState = {};

function LoginFormContent() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") ?? "/dashboard";

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [signInState, signInFormAction, signInPending] = useActionState(signInAction, initialState);

  return (
    <>
      <div className="flex w-full lg:w-[34rem] flex-col justify-center px-6 sm:px-12 py-10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <TrendingUp className="h-5 w-5" />
              </div>
              <span className="font-semibold text-lg tracking-tight">Pipeline OS</span>
            </div>
            <Link
              href="/dashboard"
              className="text-xs text-primary font-medium hover:underline flex items-center gap-1 bg-primary/10 px-2.5 py-1 rounded-md"
            >
              Go to Dashboard &rarr;
            </Link>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in with your work email or click 1-click access to explore.
          </p>


          <div className="mt-6">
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
                <Label htmlFor="email">Work Email</Label>
                <div className="relative">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                    className="pr-10"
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
                {signInPending ? "Signing in…" : "Sign In to Workspace"}
              </Button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <form action={enterDemoAction}>
              <Button
                type="submit"
                variant="outline"
                className="w-full gap-2 h-10 border-primary/40 text-primary hover:bg-primary/5 font-medium transition-colors"
              >
                <Sparkles className="h-4 w-4 text-primary" />
                Explore with Demo Admin (1-Click Access)
              </Button>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-border/60 text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              New to Pipeline OS?
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              Create a new workspace account <ArrowRight className="h-3.5 w-3.5" />
            </Link>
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


