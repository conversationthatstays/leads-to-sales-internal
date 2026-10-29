"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, RotateCcw, LogOut } from "lucide-react";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root application error boundary caught:", error);
  }, [error]);

  function handleResetSession() {
    document.cookie = "pipeline_demo_mode=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "pipeline_demo_user_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    window.location.href = "/login";
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4 shadow-sm">
        <AlertCircle className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        We encountered an issue loading this page. This often happens if an older session is cached in your browser.
      </p>

      {error?.message && (
        <pre className="mt-4 max-w-lg overflow-x-auto rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground text-left font-mono border border-border">
          {error.message}
        </pre>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => reset()} variant="default" className="gap-2">
          <RotateCcw className="h-4 w-4" /> Try again
        </Button>
        <Button onClick={handleResetSession} variant="outline" className="gap-2 border-border">
          <LogOut className="h-4 w-4" /> Reset Session & Return to Login
        </Button>
      </div>
    </div>
  );
}
