import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPanel } from "@/components/admin-panel";
import { SignOutForm } from "@/components/sign-out-form";
import { UploadMaterialForm } from "@/components/upload-material-form";
import { formatDate, formatDateTime, formatFileSize, getDashboardData } from "@/lib/astronomy";
import { createClient } from "@/lib/supabase/server";

function SetupNotice({ message }: { message: string }) {
  return (
    <section className="glass-panel section-panel">
      <p className="eyebrow">Setup Required</p>
      <h2>Supabase 資料表尚未完成</h2>
      <p className="muted">
        目前管理者已經可以登入，但新的 Supabase 專案還缺少教材平台所需的資料表，因此首頁資料無法載入。
      </p>
      <p className="error-text">{message}</p>
      <p className="notice">
        請到 Supabase SQL Editor 執行 <strong>`supabase/schema.sql`</strong> 後再重新整理頁面。
      </p>
      <div className="docs-actions">
        <Link href="/docs" className="secondary-button">
          查看建置說明
        </Link>
      </div>
    </section>
  );
}

function getCommentPreview(body: string) {
  return body.length > 88 ? `${body.slice(0, 88)}...` : body;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  try {
    const { profile, materials, stats, recentComments, adminOverview } = await getDashboardData(user.id);

    return (
      <main className="page-shell">
        <section className="dashboard-hero">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1 className="dashboard-title">晨光天文教材中心</h1>
            <p className="muted">
              {profile?.full_name ?? user.email ?? "使用者"}，登入後即可查看教材、開啟連結、下載檔案，並與其他使用者進行留言討論。
            </p>
            {profile?.role === "super_admin" ? <p className="success-text">目前使用最高權限管理者帳號。</p> : null}
          </div>
          <SignOutForm />
        </section>

        <section className="stats-grid">
          <article className="info-card">
            <span className="stat-label">教材總數</span>
            <strong>{stats.materialCount}</strong>
            <p className="muted">目前站內可供瀏覽、下載與討論的教材數量。</p>
          </article>
          <article className="info-card">
            <span className="stat-label">留言總數</span>
            <strong>{stats.commentCount}</strong>
            <p className="muted">所有教材累積的公開留言。</p>
          </article>
          <article className="info-card">
            <span className="stat-label">本月新增</span>
            <strong>{stats.newThisMonth}</strong>
            <p className="muted">本月新上架的教材數量。</p>
          </article>
        </section>

        <section className="dashboard-grid">
          <div className="glass-panel section-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Upload</p>
                <h2>新增教材</h2>
              </div>
            </div>
            <UploadMaterialForm />
          </div>

          <div className="glass-panel section-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Recent Comments</p>
                <h2>最新留言</h2>
              </div>
            </div>

            <div className="stack-list">
              {recentComments.length ? (
                recentComments.map((comment) => (
                  <article key={comment.id} className="list-card comment-activity-card">
                    <div className="list-card-top">
                      <strong>{comment.authorName}</strong>
                      <span className="muted">{formatDateTime(comment.createdAt)}</span>
                    </div>
                    <Link className="list-card-link" href={`/materials/${comment.materialId}` as Route}>
                      {comment.materialTitle}
                    </Link>
                    <p className="muted">{getCommentPreview(comment.body)}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">目前還沒有留言。只要有人在教材頁送出留言，這裡就會立即顯示最新內容。</p>
              )}
            </div>
          </div>
        </section>

        {adminOverview ? <AdminPanel overview={adminOverview} /> : null}

        <section className="section-heading standalone-heading">
          <div>
            <p className="eyebrow">Materials</p>
            <h2>教材清單</h2>
          </div>
        </section>

        <section className="material-grid">
          {materials.length ? (
            materials.map((material) => (
              <article key={material.id} className="glass-panel material-card">
                <div className="material-card-top">
                  <span className="category-pill">{material.category}</span>
                  <span className="muted">{formatDate(material.createdAt)}</span>
                </div>
                <h3>{material.title}</h3>
                <p className="muted">{material.description}</p>
                <div className="material-meta">
                  <span>上傳者：{material.authorName}</span>
                  <span>{material.sourceType === "link" ? "類型：網頁連結" : `檔名：${material.fileName}`}</span>
                  <span>{material.sourceType === "link" ? `連結：${material.fileUrl}` : `大小：${formatFileSize(material.fileSize)}`}</span>
                  <span>留言數：{material.commentCount}</span>
                </div>
                <div className="material-actions">
                  <a className="secondary-button" href={material.fileUrl} target="_blank" rel="noreferrer">
                    {material.sourceType === "link" ? "開啟連結" : "下載教材"}
                  </a>
                  <Link className="primary-button" href={`/materials/${material.id}` as Route}>
                    查看討論
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <article className="glass-panel empty-panel">
              <h3>目前還沒有教材</h3>
              <p className="muted">先新增第一份教材或網頁連結後，其他登入使用者就能看到教材清單並參與留言討論。</p>
            </article>
          )}
        </section>
      </main>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "發生未知錯誤";

    return (
      <main className="page-shell">
        <section className="dashboard-hero">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1 className="dashboard-title">晨光天文教材中心</h1>
          </div>
          <SignOutForm />
        </section>
        <SetupNotice message={message} />
      </main>
    );
  }
}
