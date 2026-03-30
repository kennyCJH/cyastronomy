import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CommentForm } from "@/components/comment-form";
import { SignOutForm } from "@/components/sign-out-form";
import { formatDateTime, formatFileSize, getMaterialDetail } from "@/lib/astronomy";
import { createClient } from "@/lib/supabase/server";

function getFileExtension(fileName: string) {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.at(-1) ?? "" : "";
}

function MaterialPreview({
  fileName,
  fileUrl,
  sourceType
}: {
  fileName: string;
  fileUrl: string;
  sourceType: "file" | "link";
}) {
  if (sourceType === "link") {
    return (
      <section className="preview-panel">
        <p className="eyebrow">Preview</p>
        <h2>網頁連結</h2>
        <p className="notice">這份教材是外部網頁連結，請點擊上方按鈕前往查看原始內容。</p>
        <a className="secondary-button" href={fileUrl} target="_blank" rel="noreferrer">
          開啟外部連結
        </a>
      </section>
    );
  }

  const extension = getFileExtension(fileName);

  if (extension === "pdf") {
    return (
      <section className="preview-panel">
        <p className="eyebrow">Preview</p>
        <h2>檔案預覽</h2>
        <iframe className="preview-frame" src={`${fileUrl}#toolbar=1`} title={`preview-${fileName}`} />
      </section>
    );
  }

  if (["png", "jpg", "jpeg", "webp", "gif"].includes(extension)) {
    return (
      <section className="preview-panel">
        <p className="eyebrow">Preview</p>
        <h2>檔案預覽</h2>
        <img className="preview-image" src={fileUrl} alt={fileName} />
      </section>
    );
  }

  return (
    <section className="preview-panel">
      <p className="eyebrow">Preview</p>
      <h2>檔案預覽</h2>
      <p className="notice">這個檔案格式目前不提供內嵌預覽，請使用上方按鈕下載後查看。</p>
    </section>
  );
}

export default async function MaterialDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  try {
    const material = await getMaterialDetail(id);

    if (!material) {
      notFound();
    }

    return (
      <main className="page-shell">
        <div className="dashboard-hero">
          <Link href="/dashboard" className="back-link">
            返回教材清單
          </Link>
          <SignOutForm />
        </div>

        <section className="detail-grid">
          <article className="glass-panel section-panel detail-main">
            <span className="category-pill">{material.category}</span>
            <h1>{material.title}</h1>
            <p className="detail-description muted">{material.description}</p>

            <div className="detail-meta">
              <span>上傳者：{material.authorName}</span>
              <span>上傳時間：{formatDateTime(material.createdAt)}</span>
              <span>{material.sourceType === "link" ? "類型：網頁連結" : `檔名：${material.fileName}`}</span>
              <span>{material.sourceType === "link" ? `連結：${material.fileUrl}` : `檔案大小：${formatFileSize(material.fileSize)}`}</span>
              <span>留言數：{material.comments.length}</span>
            </div>

            <div className="material-actions">
              <a className="primary-button" href={material.fileUrl} target="_blank" rel="noreferrer">
                {material.sourceType === "link" ? "開啟連結" : "下載教材"}
              </a>
            </div>

            <MaterialPreview fileName={material.fileName} fileUrl={material.fileUrl} sourceType={material.sourceType} />
          </article>

          <aside className="glass-panel section-panel">
            <p className="eyebrow">Discussion</p>
            <h2>留言討論</h2>
            <p className="muted">可以在這裡發問、補充教學想法，或回饋教材是否清楚。留言送出後會同步顯示在儀表板的最新留言。</p>
            <CommentForm materialId={material.id} />
          </aside>
        </section>

        <section className="section-heading standalone-heading">
          <div>
            <p className="eyebrow">Comments</p>
            <h2>所有留言</h2>
          </div>
        </section>

        <section className="comment-list">
          {material.comments.length ? (
            material.comments.map((comment) => (
              <article key={comment.id} className="glass-panel comment-card">
                <div className="comment-meta">
                  <strong>{comment.authorName}</strong>
                  <span className="muted">{formatDateTime(comment.createdAt)}</span>
                </div>
                <p className="comment-body">{comment.body}</p>
              </article>
            ))
          ) : (
            <article className="glass-panel empty-panel">
              <h3>目前還沒有留言</h3>
              <p className="muted">歡迎留下第一則問題或教學回饋，送出後其他登入使用者就能一起參與討論。</p>
            </article>
          )}
        </section>
      </main>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "發生未知錯誤";

    return (
      <main className="page-shell">
        <div className="dashboard-hero">
          <Link href="/dashboard" className="back-link">
            返回教材清單
          </Link>
          <SignOutForm />
        </div>
        <section className="glass-panel section-panel">
          <p className="eyebrow">Setup Required</p>
          <h2>教材資料暫時無法載入</h2>
          <p className="error-text">{message}</p>
          <p className="notice">請先確認 Supabase 資料表與 Storage bucket 已建立完成，再重新整理頁面。</p>
        </section>
      </main>
    );
  }
}
