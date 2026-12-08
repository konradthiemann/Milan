import { Notice } from "./Notice";

export interface FlashParams {
  msg?: string;
  err?: string;
}

export function Flash({ msg, err }: FlashParams): JSX.Element | null {
  if (err) return <Notice tone="danger">{err}</Notice>;
  if (msg) return <Notice tone="ok">{msg}</Notice>;
  return null;
}
