import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function RootPage() {


  let user = null;
  try {
    const supabase = await createClient();
    const auth = await supabase.auth.getUser();
    user = auth.data.user;
  } catch {
    // Unconfigured Supabase fallback
  }

  if (user) {
    redirect("/dashboard");
  }

  redirect("/login");
}

