"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createCommentAction } from "@/app/actions/materials";
import { FormStatusButton } from "@/components/form-status-button";
import type { AuthFormState } from "@/lib/types";

const initialState: AuthFormState = {};

export function CommentForm({ materialId }: { materialId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const action = createCommentAction.bind(null, materialId);
  const [state, formAction] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [router, state.success]);

  return (
    <form action={formAction} ref={formRef}>
      <div className="field">
        <label htmlFor="body">留言內容</label>
        <textarea
          id="body"
          name="body"
          maxLength={1000}
          placeholder="輸入你的問題、補充說明或討論內容。送出後，其他登入使用者都能在教材頁與最新留言中看到。"
          required
        />
        <span className="field-help">留言會公開顯示給已登入的使用者。</span>
      </div>

      <FormStatusButton className="primary-button" pendingText="送出中...">
        送出留言
      </FormStatusButton>

      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}
