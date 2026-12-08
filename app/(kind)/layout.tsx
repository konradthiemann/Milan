import Link from "next/link";

import { BottomNav } from "@/components/BottomNav";
import { getCategory } from "@/lib/categories";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function KidLayout({ children }: { children: React.ReactNode }): Promise<JSX.Element> {
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });
  const cat = session ? getCategory(session.category) : null;
  // Gleiche Ampel wie im Timer: läuft = grün, Zeit um = rot, pausiert = neutral
  const overTime =
    session?.targetMinutes != null &&
    !session.pausedAt &&
    Date.now() - session.startedAt.getTime() - session.pausedMs >= session.targetMinutes * 60_000;
  const barTone = session?.pausedAt ? "bg-surface-2 text-ink" : overTime ? "bg-danger-strong text-white" : "bg-ok-strong text-ink";
  return (
    <div className="mx-auto min-h-screen max-w-md pb-[4rem] xs:pb-[4.75rem]">
      {session && cat ? (
        <Link
          href="/timer"
          className={`sticky top-0 z-header flex items-center justify-between gap-2 px-2 py-1.5 text-sm font-extrabold xs:px-3 xs:py-2 ${barTone}`}
        >
          <span>
            {cat.icon} {cat.label} {session.pausedAt ? "pausiert" : overTime ? "– Zeit ist um!" : "läuft"}
          </span>
          <span className="whitespace-nowrap">Timer →</span>
        </Link>
      ) : null}
      <main className="flex flex-col gap-2 p-2 xs:gap-3 xs:p-3">{children}</main>
      <BottomNav />
    </div>
  );
}
