"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { signUpAction, type AuthActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCardScene } from "@/components/auth/auth-card-scene";
import { AlertCircle, CheckCircle2, TrendingUp, Eye, EyeOff, UserPlus, Mail, User, Lock, ShieldCheck } from "lucide-react";

const initialState: AuthActionState = {};

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [signUpState, signUpFormAction, signUpPending] = useActionState(signUpAction, initialState);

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

          <h1 className="text-2xl font-semibold tracking-tight">Create Workspace Account</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Get started today with your dedicated lead-to-sales management workspace.
          </p>

          <div className="mt-6">
            {signUpState?.error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{signUpState.error}</span>
              </div>
            )}
            {signUpState?.success && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{signUpState.success}</span>
              </div>
            )}

            <form action={signUpFormAction} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Name</Label>
                <div className="relative">
                  <Input
                    id="full_name"
                    name="full_name"
                    type="text"
                    placeholder="e.g. Vikram Sharma"
                    required
                    autoComplete="name"
                    className="pr-10"
                  />
                  <User className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Work Email</Label>
                <div className="relative">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                    className="pr-10"
                  />
                  <Mail className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    required
                    minLength={8}
                    autoComplete="new-password"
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

              <div className="rounded-lg bg-secondary/40 border border-border/60 p-3 text-xs text-muted-foreground flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Initial registrant automatically receives Administrator access to manage team roles and configure products.
                </span>
              </div>

              <Button
                type="submit"
                variant="default"
                className="w-full gap-2 mt-2 h-10 shadow-sm font-medium"
                disabled={signUpPending}
              >
                <UserPlus className="h-4 w-4" />
                {signUpPending ? "Creating Workspace…" : "Create Workspace Account"}
              </Button>
            </form>
          </div>

          <div className="mt-6 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign in to your workspace
            </Link>
          </div>
        </motion.div>
      </div>

      <AuthCardScene />
    </>
  );
}
