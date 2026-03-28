# Next.js + Supabase 實作說明

## 已完成內容

- 建立 `Next.js App Router` 專案骨架
- 建立 `Supabase Auth` 登入入口
- 建立第一批後端 API
- 建立 `supabase/schema.sql`
- 落地第一條真實流程：請假簽核 + 缺曠課通知

## 第一條流程說明

### 請假簽核

1. 學生送出請假單到 `POST /api/leave-requests`
2. 系統建立 `leave_requests` 資料
3. 通知導師待審
4. 若為病假且超過 2 日，自動轉送健康中心
5. 寫入 `audit_logs`

### 缺曠課通知

1. 點名系統或人工輸入呼叫 `POST /api/attendance-alerts`
2. 系統建立 `attendance_records`
3. 先通知導師
4. 若缺席節數達門檻，自動通知家長
5. 排程可呼叫 `POST /api/automation/daily-attendance` 進行補發

## 建議你下一步先接的功能

1. 將登入後的使用者角色寫入 `profiles`
2. 在 `/dashboard` 接 Supabase 真實查詢而非 mock data
3. 補上「簽核通過 / 駁回」API
4. 串接 email 或 LINE 實際通知
5. 補齊 row-level security 權限條件
