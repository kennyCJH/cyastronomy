import type {
  AdminCommentSummary,
  AdminOverview,
  CommentItem,
  MaterialDetail,
  MaterialSourceType,
  MaterialSummary,
  Profile
} from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

function isExternalUrl(path: string) {
  return /^https?:\/\//i.test(path);
}

function buildMaterialUrl(path: string) {
  if (isExternalUrl(path)) {
    return path;
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) {
    return "#";
  }

  return `${baseUrl}/storage/v1/object/public/materials/${path}`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).format(new Date(value));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function formatFileSize(size: number) {
  if (size <= 0) {
    return "不適用";
  }

  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

type MaterialRow = {
  id: string;
  title: string;
  description: string;
  category: MaterialSummary["category"];
  created_at: string;
  file_name: string;
  file_path: string;
  file_size: number;
  profiles: Array<{ full_name: string }> | null;
};

type CommentRow = {
  id: string;
  body: string;
  created_at: string;
  material_id: string;
  profiles: Array<{ full_name: string }> | null;
};

type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: Profile["role"];
};

function getProfileName(profileRows: Array<{ full_name: string }> | null | undefined) {
  return profileRows?.[0]?.full_name ?? "未命名使用者";
}

function detectSourceType(path: string): MaterialSourceType {
  return isExternalUrl(path) ? "link" : "file";
}

function mapMaterial(row: MaterialRow, commentCount: number): MaterialSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    sourceType: detectSourceType(row.file_path),
    createdAt: row.created_at,
    fileName: row.file_name,
    filePath: row.file_path,
    fileSize: Number(row.file_size ?? 0),
    fileUrl: buildMaterialUrl(row.file_path),
    authorName: getProfileName(row.profiles),
    commentCount
  };
}

function buildRecentComments(comments: CommentRow[], materials: MaterialSummary[]) {
  const materialTitleMap = new Map(materials.map((material) => [material.id, material.title]));

  return comments.slice(0, 5).map(
    (comment): CommentItem => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      authorName: getProfileName(comment.profiles),
      materialId: comment.material_id,
      materialTitle: materialTitleMap.get(comment.material_id) ?? "未找到教材"
    })
  );
}

async function getAdminOverview(materials: MaterialSummary[]): Promise<AdminOverview> {
  const supabase = await createClient();

  const [{ data: users, error: usersError }, { data: comments, error: commentsError }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role").order("created_at", { ascending: false }).limit(8),
    supabase
      .from("material_comments")
      .select("id, body, material_id, profiles!material_comments_author_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(8)
  ]);

  if (usersError) {
    throw new Error(usersError.message);
  }

  if (commentsError) {
    throw new Error(commentsError.message);
  }

  const materialTitleMap = new Map(materials.map((material) => [material.id, material.title]));

  const adminComments: AdminCommentSummary[] = ((comments ?? []) as Array<{
    id: string;
    body: string;
    material_id: string;
    profiles: Array<{ full_name: string }> | null;
  }>).map((comment) => ({
    id: comment.id,
    body: comment.body,
    materialId: comment.material_id,
    materialTitle: materialTitleMap.get(comment.material_id) ?? "未找到教材",
    authorName: getProfileName(comment.profiles)
  }));

  return {
    users: ((users ?? []) as ProfileRow[]).map((user) => ({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    })),
    materials: materials.slice(0, 8).map((material) => ({
      id: material.id,
      title: material.title,
      filePath: material.filePath,
      authorName: material.authorName
    })),
    comments: adminComments
  };
}

export async function getDashboardData(userId: string) {
  const supabase = await createClient();

  const [{ data: profile }, { data: materialRows, error: materialsError }, { data: commentRows, error: commentsError }] =
    await Promise.all([
      supabase.from("profiles").select("id, full_name, email, role").eq("id", userId).single(),
      supabase
        .from("astronomy_materials")
        .select(
          "id,title,description,category,created_at,file_name,file_path,file_size,profiles!astronomy_materials_author_id_fkey(full_name)"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("material_comments")
        .select("id, body, created_at, material_id, profiles!material_comments_author_id_fkey(full_name)")
        .order("created_at", { ascending: false })
    ]);

  if (materialsError) {
    throw new Error(materialsError.message);
  }

  if (commentsError) {
    throw new Error(commentsError.message);
  }

  const comments = (commentRows ?? []) as CommentRow[];
  const commentCountMap = comments.reduce<Record<string, number>>((acc, comment) => {
    acc[comment.material_id] = (acc[comment.material_id] ?? 0) + 1;
    return acc;
  }, {});

  const materials = ((materialRows ?? []) as MaterialRow[]).map((row) =>
    mapMaterial(row, commentCountMap[row.id] ?? 0)
  );

  const now = new Date();
  const typedProfile = (profile as Profile | null) ?? null;

  return {
    profile: typedProfile,
    materials,
    recentComments: buildRecentComments(comments, materials),
    stats: {
      materialCount: materials.length,
      commentCount: comments.length,
      newThisMonth: materials.filter((material) => {
        const createdAt = new Date(material.createdAt);
        return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
      }).length
    },
    adminOverview: typedProfile?.role === "super_admin" ? await getAdminOverview(materials) : null
  };
}

export async function getMaterialDetail(id: string): Promise<MaterialDetail | null> {
  const supabase = await createClient();

  const [{ data: materialRow, error: materialError }, { data: commentRows, error: commentsError }] =
    await Promise.all([
      supabase
        .from("astronomy_materials")
        .select(
          "id,title,description,category,created_at,file_name,file_path,file_size,profiles!astronomy_materials_author_id_fkey(full_name)"
        )
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("material_comments")
        .select("id, body, created_at, material_id, profiles!material_comments_author_id_fkey(full_name)")
        .eq("material_id", id)
        .order("created_at", { ascending: false })
    ]);

  if (materialError) {
    throw new Error(materialError.message);
  }

  if (commentsError) {
    throw new Error(commentsError.message);
  }

  if (!materialRow) {
    return null;
  }

  const commentList = ((commentRows ?? []) as CommentRow[]).map((comment) => ({
    id: comment.id,
    body: comment.body,
    createdAt: comment.created_at,
    authorName: getProfileName(comment.profiles)
  }));

  return {
    ...mapMaterial(materialRow as MaterialRow, commentList.length),
    comments: commentList
  };
}
