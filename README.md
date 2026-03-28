# 晨光天文教材平台

這是一套以 `Next.js + Supabase` 建立的教材平台，提供：

- 帳號密碼註冊、登入、登出
- 晨光天文教材檔案上傳
- 教材列表與下載
- 每份教材的留言討論
- Supabase 資料表、Storage bucket 與 RLS 權限設定

## 本地啟動

1. 安裝套件：`npm install`
2. 建立 `.env.local`，填入 Supabase 專案資訊
3. 在 Supabase SQL Editor 執行 [`supabase/schema.sql`](C:\Users\USER\Documents\Codex-kenny\supabase\schema.sql)
4. 啟動專案：`npm run dev`

## 必要環境變數

參考 [`.env.example`](C:\Users\USER\Documents\Codex-kenny\.env.example)：

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 主要頁面

- `/`：平台介紹、註冊與登入
- `/dashboard`：教材上傳與教材總覽
- `/materials/[id]`：教材詳細頁與留言討論
- `/docs`：建置說明
