interface NoticeProps {
  tone?: "ok" | "warning" | "danger" | "info";
  children: React.ReactNode;
}

const TONES = {
  ok: "bg-ok-soft",
  warning: "bg-warning-soft",
  danger: "bg-danger-soft",
  info: "bg-brand-soft"
};

export function Notice({ tone = "info", children }: NoticeProps): JSX.Element {
  return <div className={`rounded-field border-2 border-edge px-3 py-2 text-sm font-semibold text-ink ${TONES[tone]}`}>{children}</div>;
}
