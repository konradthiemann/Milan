"use client";

import { useFormStatus } from "react-dom";

interface SubmitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
}

// Volle Klassennamen, damit Tailwind sie beim Scannen findet.
const VARIANTS = { primary: "btn-primary", secondary: "btn-secondary", danger: "btn-danger" } as const;

export function SubmitButton({ variant = "primary", className = "", children, ...rest }: SubmitButtonProps): JSX.Element {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} className={`${VARIANTS[variant]} ${className}`} {...rest}>
      {pending ? "…" : children}
    </button>
  );
}
