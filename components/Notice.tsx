interface NoticeProps {
  tone?: "ok" | "warning" | "danger" | "info";
  children: React.ReactNode;
}

const TONES = {
  ok: "bg-ok-soft text-ink border-ok/30",
  warning: "bg-warning-soft text-ink border-warning/30",
  danger: "bg-danger-soft text-ink border-danger/30",
  info: "bg-brand-soft text-ink border-brand/30"
};

export function Notice({ tone = "info", children }: NoticeProps): JSX.Element {
  return <div className={`rounded-field border px-3 py-2 text-sm ${TONES[tone]}`}>{children}</div>;
}
