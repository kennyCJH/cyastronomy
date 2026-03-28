import Link from "next/link";

const setupSteps = [
  "在 Supabase 專案的 SQL Editor 執行 supabase/schema.sql，建立資料表、RLS 與 Storage bucket。",
  "確認 Authentication 的 Email / Password 已啟用，讓老師可用帳號密碼註冊登入。",
  "把 .env.example 內容填入 .env.local，至少要有 NEXT_PUBLIC_SUPABASE_URL 與 NEXT_PUBLIC_SUPABASE_ANON_KEY。",
  "啟動開發環境後，先註冊一個帳號，再到儀表板測試教材上傳與留言流程。"
];

export default function DocsPage() {
  return (
    <main className="page-shell docs-shell">
      <section className="glass-panel section-panel">
        <p className="eyebrow">Setup</p>
        <h1>建置說明</h1>
        <div className="stack-list">
          {setupSteps.map((step, index) => (
            <article key={step} className="list-card">
              <div className="doc-step">
                <span className="workflow-number">{index + 1}</span>
                <p>{step}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="docs-actions">
          <Link href="/" className="secondary-button">
            回到首頁
          </Link>
          <Link href="/dashboard" className="primary-button">
            前往平台
          </Link>
        </div>
      </section>

      <section className="glass-panel section-panel">
        <p className="eyebrow">Features</p>
        <h2>這版已完成的功能</h2>
        <ul className="feature-list">
          <li>帳號密碼註冊、登入與登出</li>
          <li>Supabase profiles、教材、留言資料表與權限控制</li>
          <li>教材檔案上傳至 Supabase Storage</li>
          <li>教材清單、下載連結與個別討論頁</li>
          <li>留言討論與儀表板最新互動摘要</li>
        </ul>
      </section>
    </main>
  );
}
