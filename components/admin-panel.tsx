"use client";

import { useActionState } from "react";
import {
  deleteCommentAdminAction,
  deleteMaterialAdminAction,
  updateUserRoleAction
} from "@/app/actions/admin";
import { FormStatusButton } from "@/components/form-status-button";
import type { AdminOverview, AuthFormState, UserRole } from "@/lib/types";

const initialState: AuthFormState = {};

function RoleForm({ userId, role }: { userId: string; role: UserRole }) {
  const [state, action] = useActionState(updateUserRoleAction, initialState);
  const nextRole: UserRole = role === "super_admin" ? "member" : "super_admin";

  return (
    <form action={action} className="admin-inline-form">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={nextRole} />
      <FormStatusButton className="secondary-button" pendingText="更新中...">
        {nextRole === "super_admin" ? "設為管理者" : "降為一般成員"}
      </FormStatusButton>
      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}

function DeleteMaterialForm({ materialId, filePath }: { materialId: string; filePath: string }) {
  const [state, action] = useActionState(deleteMaterialAdminAction, initialState);

  return (
    <form action={action} className="admin-inline-form">
      <input type="hidden" name="materialId" value={materialId} />
      <input type="hidden" name="filePath" value={filePath} />
      <FormStatusButton className="secondary-button" pendingText="刪除中...">
        刪除教材
      </FormStatusButton>
      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}

function DeleteCommentForm({ commentId }: { commentId: string }) {
  const [state, action] = useActionState(deleteCommentAdminAction, initialState);

  return (
    <form action={action} className="admin-inline-form">
      <input type="hidden" name="commentId" value={commentId} />
      <FormStatusButton className="secondary-button" pendingText="刪除中...">
        刪除留言
      </FormStatusButton>
      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}

export function AdminPanel({ overview }: { overview: AdminOverview }) {
  return (
    <section className="glass-panel section-panel admin-panel-grid">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Admin</p>
          <h2>管理者控制台</h2>
        </div>
      </div>

      <div className="admin-grid">
        <div className="list-card">
          <h3>使用者角色</h3>
          <div className="stack-list">
            {overview.users.map((user) => (
              <article key={user.id} className="list-card">
                <div className="list-card-top">
                  <strong>{user.fullName}</strong>
                  <span className="category-pill">{user.role}</span>
                </div>
                <p className="muted">{user.email}</p>
                <RoleForm userId={user.id} role={user.role} />
              </article>
            ))}
          </div>
        </div>

        <div className="list-card">
          <h3>教材管理</h3>
          <div className="stack-list">
            {overview.materials.map((material) => (
              <article key={material.id} className="list-card">
                <strong>{material.title}</strong>
                <p className="muted">上傳者：{material.authorName}</p>
                <DeleteMaterialForm materialId={material.id} filePath={material.filePath} />
              </article>
            ))}
          </div>
        </div>

        <div className="list-card">
          <h3>留言管理</h3>
          <div className="stack-list">
            {overview.comments.map((comment) => (
              <article key={comment.id} className="list-card">
                <strong>{comment.materialTitle}</strong>
                <p className="muted">留言者：{comment.authorName}</p>
                <p className="muted">{comment.body}</p>
                <DeleteCommentForm commentId={comment.id} />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
