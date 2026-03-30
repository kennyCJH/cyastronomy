"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadMaterialAction } from "@/app/actions/materials";
import { FormStatusButton } from "@/components/form-status-button";
import type { AuthFormState, MaterialSourceType } from "@/lib/types";
import { MATERIAL_CATEGORIES } from "@/lib/types";

const initialState: AuthFormState = {};

export function UploadMaterialForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [sourceType, setSourceType] = useState<MaterialSourceType>("file");
  const [state, formAction] = useActionState(uploadMaterialAction, initialState);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setSourceType("file");
      router.refresh();
    }
  }, [router, state.success]);

  return (
    <form action={formAction} ref={formRef}>
      <div className="field">
        <label htmlFor="title">教材標題</label>
        <input id="title" name="title" placeholder="例如：八大行星教學簡報" required />
      </div>

      <div className="field">
        <label htmlFor="category">教材分類</label>
        <select id="category" name="category" defaultValue={MATERIAL_CATEGORIES[0]}>
          {MATERIAL_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="description">教材介紹</label>
        <textarea
          id="description"
          name="description"
          placeholder="說明這份教材適合哪些年級、重點內容，以及建議的使用方式。"
          required
        />
      </div>

      <div className="field">
        <span>教材來源</span>
        <div className="auth-tabs">
          <button
            className={`ghost-button ${sourceType === "file" ? "auth-tab-active" : ""}`}
            type="button"
            onClick={() => setSourceType("file")}
          >
            檔案上傳
          </button>
          <button
            className={`ghost-button ${sourceType === "link" ? "auth-tab-active" : ""}`}
            type="button"
            onClick={() => setSourceType("link")}
          >
            網頁連結
          </button>
        </div>
        <input type="hidden" name="sourceType" value={sourceType} />
      </div>

      {sourceType === "file" ? (
        <div className="field">
          <label htmlFor="file">教材檔案</label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png"
            required={sourceType === "file"}
          />
          <span className="field-help">支援 PDF、PowerPoint、Word 與常見圖片格式，單檔上限 15MB。</span>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="linkUrl">網頁連結</label>
          <input
            id="linkUrl"
            name="linkUrl"
            type="url"
            placeholder="https://example.com/astronomy-course"
            required={sourceType === "link"}
          />
          <span className="field-help">可貼上教學網站、影片頁面或雲端教材連結。</span>
        </div>
      )}

      <FormStatusButton className="primary-button" pendingText={sourceType === "file" ? "上傳中..." : "建立中..."}>
        {sourceType === "file" ? "上傳教材" : "新增連結"}
      </FormStatusButton>

      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}
