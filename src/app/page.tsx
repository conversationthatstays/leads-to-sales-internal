import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_MODE, DEMO_COOKIE_NAME, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import { createClient } from "@/lib/supabase/server";

export default async function RootPage() {
  const cookieStore = await cookies();
  const isDemo = DEMO_MODE || cookieStore.get(DEMO_COOKIE_NAME)?.value === "true";

  if (isDemo) {
    const activeUserId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value;
    if (activeUserId) {
      redirect("/dashboard");
    } else {
      redirect("/login");
    }
  }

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

