"use client";

import { useActionState, useMemo, useState } from "react";
import { signInAction, signUpAction } from "@/app/actions/auth";
import { FormStatusButton } from "@/components/form-status-button";
import type { AuthFormState } from "@/lib/types";

const initialState: AuthFormState = {};

function SignInForm({
  redirectTo,
  state,
  action
}: {
  redirectTo: string;
  state: AuthFormState;
  action: (formData: FormData) => void;
}) {
  return (
    <form action={action} key="signin-form">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <div className="field">
        <label htmlFor="signin-email">Email</label>
        <input id="signin-email" name="email" type="email" placeholder="teacher@example.com" required />
      </div>
      <div className="field">
        <label htmlFor="signin-password">密碼</label>
        <input
          id="signin-password"
          name="password"
          type="password"
          placeholder="至少 8 個字"
          minLength={8}
          required
        />
      </div>
      <FormStatusButton className="primary-button" pendingText="登入中...">
        登入
      </FormStatusButton>
      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}

function SignUpForm({
  redirectTo,
  state,
  action
}: {
  redirectTo: string;
  state: AuthFormState;
  action: (formData: FormData) => void;
}) {
  return (
    <form action={action} key="signup-form">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <div className="field">
        <label htmlFor="signup-name">姓名</label>
        <input id="signup-name" name="fullName" placeholder="王小明" required />
      </div>
      <div className="field">
        <label htmlFor="signup-email">Email</label>
        <input id="signup-email" name="email" type="email" placeholder="teacher@example.com" required />
      </div>
      <div className="field">
        <label htmlFor="signup-password">密碼</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          placeholder="至少 8 碼，需含英文與數字"
          minLength={8}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="signup-confirm-password">確認密碼</label>
        <input
          id="signup-confirm-password"
          name="confirmPassword"
          type="password"
          placeholder="請再次輸入密碼"
          minLength={8}
          required
        />
      </div>
      <p className="field-help">送出後系統會寄確認信，完成驗證後才能正式登入。</p>
      <FormStatusButton className="primary-button" pendingText="送出註冊中...">
        送出註冊
      </FormStatusButton>
      {state.error ? <p className="error-text">{state.error}</p> : null}
      {state.success ? <p className="success-text">{state.success}</p> : null}
    </form>
  );
}

export function AuthPanel({ redirectTo }: { redirectTo?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInFormAction] = useActionState(signInAction, initialState);
  const [signUpState, signUpFormAction] = useActionState(signUpAction, initialState);
  const safeRedirectTo = useMemo(
    () => (redirectTo?.startsWith("/") ? redirectTo : "/dashboard"),
    [redirectTo]
  );

  return (
    <section className="glass-panel auth-panel">
      <p className="eyebrow">Account</p>
      <h2>{mode === "signin" ? "登入平台" : "建立帳號"}</h2>
      <p className="muted">
        {mode === "signin"
          ? "登入後才能查看教材清單、下載檔案與參與留言討論。"
          : "建立新帳號後，會寄確認信到你的 Email，完成驗證後即可登入。"}
      </p>

      <div className="auth-tabs">
        <button
          type="button"
          aria-pressed={mode === "signin"}
          className={`ghost-button ${mode === "signin" ? "auth-tab-active" : ""}`}
          onClick={() => setMode("signin")}
        >
          登入
        </button>
        <button
          type="button"
          aria-pressed={mode === "signup"}
          className={`ghost-button ${mode === "signup" ? "auth-tab-active" : ""}`}
          onClick={() => setMode("signup")}
        >
          註冊
        </button>
      </div>

      {mode === "signin" ? (
        <SignInForm redirectTo={safeRedirectTo} state={signInState} action={signInFormAction} />
      ) : (
        <SignUpForm redirectTo={safeRedirectTo} state={signUpState} action={signUpFormAction} />
      )}
    </section>
  );
}
