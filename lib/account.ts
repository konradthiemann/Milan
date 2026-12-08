import "server-only";

import type { Account } from "@prisma/client";

import { hashPassword } from "./auth";
import { prisma } from "./prisma";

/**
 * Liefert den (einzigen) Account. Existiert noch keiner, wird er einmalig aus
 * den Env-Variablen MILAN_USERNAME / MILAN_PASSWORD / PARENT_PASSWORD
 * angelegt. Danach sind die Passwoerter nur noch im Elternbereich aenderbar.
 */
export async function getOrBootstrapAccount(): Promise<Account | null> {
  const existing = await prisma.account.findUnique({ where: { id: 1 } });
  if (existing) return existing;

  const username = process.env.MILAN_USERNAME?.trim().toLowerCase();
  const password = process.env.MILAN_PASSWORD;
  const parentPassword = process.env.PARENT_PASSWORD;
  if (!username || !password || !parentPassword) return null;

  return prisma.account.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      childName: process.env.MILAN_NAME?.trim() || "Milan",
      username,
      passwordHash: await hashPassword(password),
      parentPasswordHash: await hashPassword(parentPassword)
    }
  });
}
