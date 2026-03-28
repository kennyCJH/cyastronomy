import { signOutAction } from "@/app/actions/auth";

export function SignOutForm() {
  return (
    <form action={signOutAction}>
      <button type="submit" className="secondary-button">
        登出
      </button>
    </form>
  );
}
