"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function FormStatusButton({
  children,
  className,
  pendingText
}: {
  children: ReactNode;
  className: string;
  pendingText: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}
