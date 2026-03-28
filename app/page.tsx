import Link from "next/link";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (user) {
    redirect((params.next?.startsWith("/") ? params.next : "/dashboard") as Route);
  }

  return (
    <main className="page-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Morning Astronomy Campus</p>
          <h1>晨光天文教材上傳與教學討論平台</h1>
          <p className="hero-text">
            這套系統專門給晨光天文教材使用，老師可以上傳教材、整理主題分類、管理教學資源，
            也能針對每一份教材留言提問與回覆，讓備課和課後討論都集中在同一個平台。
          </p>

          <div className="hero-highlights">
            <article className="highlight-card">
              <p className="eyebrow">多人使用</p>
              <strong>可直接註冊</strong>
              <p className="muted">新成員可自行建立帳號，登入後才會看到教材與下載內容。</p>
            </article>
            <article className="highlight-card">
              <p className="eyebrow">教材管理</p>
              <strong>檔案上傳</strong>
              <p className="muted">可上傳 PDF、圖片與簡報教材，並記錄標題、分類與摘要。</p>
            </article>
            <article className="highlight-card">
              <p className="eyebrow">互動交流</p>
              <strong>留言討論</strong>
              <p className="muted">每份教材都有獨立討論串，方便提問、補充與回覆。</p>
            </article>
          </div>

          <div className="hero-actions">
            <Link href="/docs" className="secondary-button">
              查看建置說明
            </Link>
          </div>
        </div>

        <AuthPanel redirectTo={params.next} />
      </section>
    </main>
  );
}
