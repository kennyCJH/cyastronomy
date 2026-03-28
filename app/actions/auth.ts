"use server";

import type { Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AuthFormState, UserRole } from "@/lib/types";

const signInSchema = z.object({
  email: z.string().email("請輸入正確的 Email"),
  password: z.string().min(8, "密碼至少需要 8 個字"),
  redirectTo: z.string().optional()
});

const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "姓名至少需要 2 個字"),
    email: z.string().email("請輸入正確的 Email"),
    password: z
      .string()
      .min(8, "密碼至少需要 8 個字")
      .regex(/[A-Za-z]/, "密碼需包含英文")
      .regex(/[0-9]/, "密碼需包含數字"),
    confirmPassword: z.string().min(8, "請再次輸入密碼"),
    redirectTo: z.string().optional()
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "兩次輸入的密碼不一致",
    path: ["confirmPassword"]
  });

function getSafeRedirectPath(redirectTo?: string) {
  if (!redirectTo || !redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    return "/dashboard";
  }

  return redirectTo;
}

async function getEmailRedirectUrl(redirectTo?: string) {
  const safePath = getSafeRedirectPath(redirectTo);
  const headerStore = await headers();
  const origin = headerStore.get("origin");

  if (!origin) {
    return undefined;
  }

  return `${origin}/auth/callback?next=${encodeURIComponent(safePath)}`;
}

function normalizeAuthError(message: string) {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "帳號或密碼錯誤。";
  }

  if (text.includes("user already registered")) {
    return "這個 Email 已經註冊過，請直接登入。";
  }

  if (text.includes("email rate limit exceeded")) {
    return "目前註冊請求較多，請稍後再試。";
  }

  if (text.includes("password should")) {
    return "密碼格式不符合要求，請至少 8 碼並包含英文與數字。";
  }

  return message;
}

async function ensureProfileRecord(user: { id: string; email?: string; user_metadata?: { full_name?: string } }) {
  const admin = createAdminClient();
  const email = user.email ?? "";
  const fullName = user.user_metadata?.full_name?.trim() || email.split("@")[0] || "未命名使用者";
  const role: UserRole = email.toLowerCase() === "klercany@gmail.com" ? "super_admin" : "member";

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const effectiveRole = existingProfile?.role === "super_admin" ? "super_admin" : role;

  const { error } = await admin.from("profiles").upsert(
    {
      id: user.id,
      full_name: fullName,
      email,
      role: effectiveRole
    },
    { onConflict: "id" }
  );

  if (error) {
    throw new Error(`建立使用者資料失敗：${error.message}`);
  }
}

export async function signInAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    const parsed = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: formData.get("redirectTo")
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "登入資料不完整" };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password
    });

    if (error) {
      return { error: normalizeAuthError(error.message) };
    }

    if (data.user) {
      await ensureProfileRecord({
        id: data.user.id,
        email: data.user.email,
        user_metadata: { full_name: data.user.user_metadata.full_name }
      });
    }

    redirect(getSafeRedirectPath(parsed.data.redirectTo) as Route);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "登入時發生未預期錯誤，請稍後再試。"
    };
  }
}

export async function signUpAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    const parsed = signUpSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      redirectTo: formData.get("redirectTo")
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "註冊資料不完整" };
    }

    const supabase = await createClient();
    const emailRedirectTo = await getEmailRedirectUrl(parsed.data.redirectTo);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName
        },
        emailRedirectTo
      }
    });

    if (error) {
      return { error: normalizeAuthError(error.message) };
    }

    if (data.user) {
      await ensureProfileRecord({
        id: data.user.id,
        email: data.user.email,
        user_metadata: { full_name: parsed.data.fullName }
      });
    }

    if (data.session) {
      redirect(getSafeRedirectPath(parsed.data.redirectTo) as Route);
    }

    return { success: "註冊成功，系統已送出確認信，請先到信箱點擊驗證連結後再登入。" };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "註冊時發生未預期錯誤，請稍後再試。"
    };
  }
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
