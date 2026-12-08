import Link from "next/link";

import { BottomNav } from "@/components/BottomNav";
import { getCategory } from "@/lib/categories";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function KidLayout({ children }: { children: React.ReactNode }): Promise<JSX.Element> {
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });
  const cat = session ? getCategory(session.category) : null;
  return (
    <div className="mx-auto min-h-screen max-w-md pb-[72px]">
      {session && cat ? (
        <Link
          href="/timer"
          className="sticky top-0 z-header flex items-center justify-between bg-brand px-3 py-2 text-sm font-semibold text-brand-on"
        >
          <span>
            {cat.icon} {cat.label} {session.pausedAt ? "pausiert" : "läuft"}
          </span>
          <span>Zum Timer →</span>
        </Link>
      ) : null}
      <main className="flex flex-col gap-3 p-3">{children}</main>
      <BottomNav />
    </div>
  );
}
