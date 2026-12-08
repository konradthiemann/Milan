import Link from "next/link";

import { BottomNav } from "@/components/BottomNav";
import { getCategory } from "@/lib/categories";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function KidLayout({ children }: { children: React.ReactNode }): Promise<JSX.Element> {
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });
  const cat = session ? getCategory(session.category) : null;
  return (
    <div className="mx-auto min-h-screen max-w-md pb-[3.5rem] xs:pb-[4.5rem]">
      {session && cat ? (
        <Link
          href="/timer"
          className="sticky top-0 z-header flex items-center justify-between gap-2 border-b-2 border-edge bg-accent px-2 py-1.5 text-sm font-extrabold text-ink xs:px-3 xs:py-2"
        >
          <span>
            {cat.icon} {cat.label} {session.pausedAt ? "pausiert" : "läuft"}
          </span>
          <span className="whitespace-nowrap">Timer →</span>
        </Link>
      ) : null}
      <main className="flex flex-col gap-2 p-2 xs:gap-3 xs:p-3">{children}</main>
      <BottomNav />
    </div>
  );
}
