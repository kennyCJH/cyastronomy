export type AuthFormState = {
  error?: string;
  success?: string;
};

export type UserRole = "member" | "super_admin";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
};

export const MATERIAL_CATEGORIES = ["星象觀測", "太陽系", "深空天體", "天文攝影", "活動講義"] as const;
export const MATERIAL_SOURCE_TYPES = ["file", "link"] as const;

export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number];
export type MaterialSourceType = (typeof MATERIAL_SOURCE_TYPES)[number];

export type MaterialSummary = {
  id: string;
  title: string;
  description: string;
  category: MaterialCategory;
  sourceType: MaterialSourceType;
  createdAt: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  fileUrl: string;
  authorName: string;
  commentCount: number;
};

export type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  authorName: string;
  materialId: string;
  materialTitle: string;
};

export type MaterialDetail = MaterialSummary & {
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    authorName: string;
  }>;
};

export type AdminUserSummary = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
};

export type AdminCommentSummary = {
  id: string;
  body: string;
  materialId: string;
  materialTitle: string;
  authorName: string;
};

export type AdminOverview = {
  users: AdminUserSummary[];
  materials: Array<Pick<MaterialSummary, "id" | "title" | "filePath" | "authorName">>;
  comments: AdminCommentSummary[];
};
