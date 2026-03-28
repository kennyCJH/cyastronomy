"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AuthFormState, UserRole } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function ensureSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("請先登入管理者帳號。");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || profile?.role !== "super_admin") {
    throw new Error("你沒有管理者權限。");
  }

  return user.id;
}

const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["member", "super_admin"])
});

export async function updateUserRoleAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    const currentUserId = await ensureSuperAdmin();
    const parsed = roleSchema.safeParse({
      userId: formData.get("userId"),
      role: formData.get("role")
    });

    if (!parsed.success) {
      return { error: "角色更新資料不完整。" };
    }

    if (parsed.data.userId === currentUserId && parsed.data.role !== "super_admin") {
      return { error: "不能移除自己的最高權限。" };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("profiles")
      .update({ role: parsed.data.role as UserRole })
      .eq("id", parsed.data.userId);

    if (error) {
      return { error: error.message };
    }

    revalidatePath("/dashboard");
    return { success: "使用者角色已更新。" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "角色更新失敗。" };
  }
}

const deleteMaterialSchema = z.object({
  materialId: z.string().uuid(),
  filePath: z.string().min(1)
});

export async function deleteMaterialAdminAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    await ensureSuperAdmin();
    const parsed = deleteMaterialSchema.safeParse({
      materialId: formData.get("materialId"),
      filePath: formData.get("filePath")
    });

    if (!parsed.success) {
      return { error: "教材刪除資料不完整。" };
    }

    const admin = createAdminClient();
    const { error: dbError } = await admin
      .from("astronomy_materials")
      .delete()
      .eq("id", parsed.data.materialId);

    if (dbError) {
      return { error: dbError.message };
    }

    const { error: storageError } = await admin.storage.from("materials").remove([parsed.data.filePath]);
    if (storageError) {
      return { error: storageError.message };
    }

    revalidatePath("/dashboard");
    return { success: "教材已刪除。" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "教材刪除失敗。" };
  }
}

const deleteCommentSchema = z.object({
  commentId: z.string().uuid()
});

export async function deleteCommentAdminAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  try {
    await ensureSuperAdmin();
    const parsed = deleteCommentSchema.safeParse({
      commentId: formData.get("commentId")
    });

    if (!parsed.success) {
      return { error: "留言刪除資料不完整。" };
    }

    const admin = createAdminClient();
    const { error } = await admin.from("material_comments").delete().eq("id", parsed.data.commentId);

    if (error) {
      return { error: error.message };
    }

    revalidatePath("/dashboard");
    return { success: "留言已刪除。" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "留言刪除失敗。" };
  }
}
