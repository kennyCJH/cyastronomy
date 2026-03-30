"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AuthFormState } from "@/lib/types";
import { MATERIAL_CATEGORIES, MATERIAL_SOURCE_TYPES } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const uploadSchema = z
  .object({
    title: z.string().trim().min(2, "教材標題至少要 2 個字"),
    description: z.string().trim().min(10, "教材介紹至少要 10 個字"),
    category: z.enum(MATERIAL_CATEGORIES),
    sourceType: z.enum(MATERIAL_SOURCE_TYPES),
    linkUrl: z.string().trim().optional().or(z.literal(""))
  })
  .superRefine((value, ctx) => {
    if (value.sourceType === "link") {
      const result = z.string().url("請輸入正確的網頁連結").safeParse(value.linkUrl);
      if (!result.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "請輸入正確的網頁連結",
          path: ["linkUrl"]
        });
      }
    }
  });

const commentSchema = z.object({
  body: z.string().trim().min(2, "留言內容至少要 2 個字").max(1000, "留言內容請控制在 1000 字內")
});

function sanitizeFilename(fileName: string) {
  const lastDot = fileName.lastIndexOf(".");
  const name = lastDot >= 0 ? fileName.slice(0, lastDot) : fileName;
  const extension = lastDot >= 0 ? fileName.slice(lastDot).toLowerCase() : "";

  const normalizedName = name.normalize("NFKD").replace(/[^\x00-\x7F]/g, "");
  const safeName = normalizedName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${safeName || "material"}${extension}`;
}

function buildUploadPath(userId: string, fileName: string) {
  return `${userId}/${Date.now()}-${sanitizeFilename(fileName)}`;
}

export async function uploadMaterialAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = uploadSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    sourceType: formData.get("sourceType"),
    linkUrl: formData.get("linkUrl")
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "請確認教材資料是否填寫完整" };
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "請先登入後再新增教材" };
  }

  const admin = createAdminClient();

  if (parsed.data.sourceType === "link") {
    const linkUrl = parsed.data.linkUrl?.trim() ?? "";
    const { error: insertError } = await admin.from("astronomy_materials").insert({
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      file_name: "網頁連結",
      file_path: linkUrl,
      file_size: 0,
      author_id: user.id
    });

    if (insertError) {
      return { error: `網頁連結建立失敗：${insertError.message}` };
    }

    revalidatePath("/dashboard");
    return { success: "網頁連結已加入教材清單。" };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "請先選擇要上傳的教材檔案" };
  }

  if (file.size > 15 * 1024 * 1024) {
    return { error: "檔案大小不可超過 15MB" };
  }

  const filePath = buildUploadPath(user.id, file.name);

  const { error: uploadError } = await admin.storage.from("materials").upload(filePath, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false
  });

  if (uploadError) {
    return { error: `檔案上傳失敗：${uploadError.message}` };
  }

  const { error: insertError } = await admin.from("astronomy_materials").insert({
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    file_name: file.name,
    file_path: filePath,
    file_size: file.size,
    author_id: user.id
  });

  if (insertError) {
    await admin.storage.from("materials").remove([filePath]);
    return { error: `教材資料寫入失敗：${insertError.message}` };
  }

  revalidatePath("/dashboard");
  return { success: "教材上傳完成，已加入教材清單。" };
}

export async function createCommentAction(
  materialId: string,
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = commentSchema.safeParse({
    body: formData.get("body")
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "請輸入有效的留言內容" };
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "請先登入後再留言" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("material_comments").insert({
    material_id: materialId,
    author_id: user.id,
    body: parsed.data.body
  });

  if (error) {
    return { error: `留言送出失敗：${error.message}` };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/materials/${materialId}`);
  return { success: "留言已送出。" };
}
