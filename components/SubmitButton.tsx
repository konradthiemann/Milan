"use client";

import { useFormStatus } from "react-dom";

interface SubmitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
}

export function SubmitButton({ variant = "primary", className = "", children, ...rest }: SubmitButtonProps): JSX.Element {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} className={`btn-${variant} ${className}`} {...rest}>
      {pending ? "…" : children}
    </button>
  );
}
