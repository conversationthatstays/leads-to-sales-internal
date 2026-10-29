"use server";

import { createClient } from "@/lib/supabase/server";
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

  // If in demo session or DEMO_MODE, authenticate in-memory
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    
    // Look up existing profile by email or alias
    let matchedProfile = demoProfiles.find(
      (p) => p.email.toLowerCase() === email || (email === "demo@pipelineos.app" && p.role === "admin")
    );

    // If custom email entered, create a profile for them so admin profile is preserved
    if (!matchedProfile) {
      const namePart = email.split("@")[0].replace(/[._]/g, " ");
      const formattedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
      const newProfile = {
        id: crypto.randomUUID(),
        full_name: formattedName,
        email,
        phone: null,
        avatar_url: null,
        role: "sales_executive" as const,
        manager_id: demoProfiles.find((p) => p.role === "sales_manager")?.id ?? null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoProfiles.push(newProfile);
      matchedProfile = newProfile;
    }

    const userId = matchedProfile.id;

    cookieStore.set(DEMO_COOKIE_NAME, "true", { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" });
    cookieStore.set(DEMO_USER_COOKIE_NAME, userId, { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" });
    redirect(targetRedirect);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return { error: "Invalid email or password. Please try again." };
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

  // If in preview/demo mode, register user and establish session
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    const existing = demoProfiles.find((p) => p.email.toLowerCase() === email);
    if (existing) {
      return { error: "An account with this email already exists." };
    }
    const newProfile = {
      id: crypto.randomUUID(),
      full_name: fullName,
      email,
      phone: null,
      avatar_url: null,
      role: "admin" as const,
      manager_id: null,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    demoProfiles.push(newProfile);
    cookieStore.set(DEMO_COOKIE_NAME, "true", { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" });
    cookieStore.set(DEMO_USER_COOKIE_NAME, newProfile.id, { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" });
    redirect("/dashboard");
  }

  try {
    const supabase = await createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://leads-to-sales-livid.vercel.app";
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role: "admin" },
        emailRedirectTo: `${siteUrl}/dashboard`,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.session) {
      redirect("/dashboard");
    }

    return { success: "Account created successfully! Check your inbox to confirm your email, then sign in." };
  } catch (err: unknown) {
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
