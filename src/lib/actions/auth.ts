"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { DEMO_COOKIE_NAME, DEMO_USER_COOKIE_NAME, DEMO_MODE, isDemoSession } from "@/lib/demo/mode";
import { DEMO_USER_ID, profiles as demoProfiles } from "@/lib/demo/store";

export interface AuthActionState {
  error?: string;
  success?: string;
}

export async function signInAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const redirectParam = String(formData.get("redirect") ?? "").trim();
  const targetRedirect = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
    ? redirectParam
    : "/dashboard";

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  if (password.length < 4) {
    return { error: "Password must be at least 4 characters." };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return { error: error.message || "Invalid email or password. Please try again." };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to connect to authentication server";
    return { error: msg };
  }

  redirect(targetRedirect);
}

export async function signUpAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!email || !password || !fullName) {
    return { error: "Fill in all fields." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    const defaultRole = email.toLowerCase().includes("admin") ? "admin" : "sales_executive";

    // 1. If admin client is available, create the user directly with email_confirm = true
    const admin = createAdminClient();
    if (admin) {
      const { data: adminUser, error: adminError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, role: defaultRole },
      });

      if (adminError) {
        // If user already exists, let them know
        if (adminError.message.includes("already registered") || adminError.message.includes("already exists")) {
          return { error: "An account with this email already exists. Please sign in." };
        }
        return { error: adminError.message };
      }

      // Upsert into profiles table
      if (adminUser?.user) {
        await admin.from("profiles").upsert({
          id: adminUser.user.id,
          full_name: fullName,
          email,
          role: defaultRole,
          is_active: true,
        });
      }

      // Sign the user in immediately so they don't even need to re-type
      const supabase = await createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (!signInError) {
        redirect("/dashboard");
      }

      return { success: "Account created and verified! You can now sign in." };
    }

    // 2. Fallback to standard Supabase signUp if admin client is not configured
    const supabase = await createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://leads-to-sales-livid.vercel.app";
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role: defaultRole },
        emailRedirectTo: `${siteUrl}/dashboard`,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.session) {
      redirect("/dashboard");
    }

    return { success: "Account created! If email confirmation is enabled, check your inbox or sign in directly." };
  } catch (err: unknown) {
    // If it's a Next.js redirect exception, re-throw it so navigation succeeds
    if (err && typeof err === "object" && "digest" in err && typeof (err as any).digest === "string" && (err as any).digest.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : "Registration failed";
    return { error: msg };
  }
}



export async function forgotPasswordAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: "If an account exists for that email, a reset link has been sent." };
}

export async function resetPasswordAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) return { error: error.message };

  redirect("/dashboard");
}

export async function enterDemoAction(_formData?: FormData | string) {
  const cookieStore = await cookies();
  const selectedUserId = typeof _formData === "string" ? _formData : DEMO_USER_ID;
  cookieStore.set(DEMO_COOKIE_NAME, "true", { path: "/", maxAge: 60 * 60 * 24 * 7 });
  cookieStore.set(DEMO_USER_COOKIE_NAME, selectedUserId, { path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect("/dashboard");
}

export async function switchDemoUserAction(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, "true", { path: "/", maxAge: 60 * 60 * 24 * 7 });
  cookieStore.set(DEMO_USER_COOKIE_NAME, userId, { path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect("/dashboard");
}

export async function exitDemoAction() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
  cookieStore.delete(DEMO_USER_COOKIE_NAME);
  redirect("/login");
}

export async function signOutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
  cookieStore.delete(DEMO_USER_COOKIE_NAME);

  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore error if supabase is unconfigured
  }

  redirect("/login");
}
