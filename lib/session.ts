import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createToken, PARENT_COOKIE, PARENT_TTL_MS, SESSION_COOKIE, SESSION_TTL_MS, verifyToken } from "./auth";

const secure = process.env.NODE_ENV === "production";

export async function startChildSession(): Promise<void> {
  cookies().set(SESSION_COOKIE, await createToken("child"), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000
  });
}

export async function startParentSession(): Promise<void> {
  cookies().set(PARENT_COOKIE, await createToken("parent"), {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: PARENT_TTL_MS / 1000
  });
}

export function endSessions(): void {
  cookies().delete(SESSION_COOKIE);
  cookies().delete(PARENT_COOKIE);
}

export function endParentSession(): void {
  cookies().delete(PARENT_COOKIE);
}

export async function isParent(): Promise<boolean> {
  return verifyToken(cookies().get(PARENT_COOKIE)?.value, "parent");
}

/** Fuer Server Actions: Middleware schuetzt nur Seitenaufrufe zuverlaessig. */
export async function requireChild(): Promise<void> {
  if (!(await verifyToken(cookies().get(SESSION_COOKIE)?.value, "child"))) redirect("/login");
}

export async function requireParent(): Promise<void> {
  await requireChild();
  if (!(await isParent())) redirect("/eltern/login");
}
