"use client";

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qvgfwggqxkpbwtyvaupa.supabase.co").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_Anon_key ||
    process.env.Anon_key ||
    "placeholder-anon-key"
  ).trim();

  return createBrowserClient(url, anonKey);
}
