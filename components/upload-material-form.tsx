"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { uploadMaterialAction } from "@/app/actions/materials";
import { FormStatusButton } from "@/components/form-status-button";
import type { AuthFormState } from "@/lib/types";
import { MATERIAL_CATEGORIES } from "@/lib/types";

const initialState: AuthFormState = {};

export function UploadMaterialForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(uploadMaterialAction, initialState);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [router, state.success]);

  return (
    <form action={formAction} ref={formRef}>
      <div className="field">
        <label htmlFor="title">教材標題</label>
        <input id="title" name="title" placeholder="例如：八大行星基礎教材" required />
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
          placeholder="說明這份教材適合哪些年級、內容重點與建議的教學方式。"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="file">教材檔案</label>
        <input
          id="file"
          name="file"
          type="file"
          accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png"
          required
        />
        <span className="field-help">支援 PDF、PowerPoint、Word 與常見圖片格式，單檔上限 15MB。</span>
      </div>

      <FormStatusButton className="primary-button" pendingText="上傳中...">
        上傳教材
      </FormStatusButton>

      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}
