import Link from "next/link";

import { parentLogout } from "@/app/actions";
import { ParentNav } from "@/components/ParentNav";

export const dynamic = "force-dynamic";

export default function ParentLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="sticky top-0 z-header flex items-center justify-between border-b border-line bg-surface px-2 py-1.5 xs:px-3 xs:py-2">
        <Link href="/" className="text-sm font-semibold text-brand">
          ‹ App
        </Link>
        <span className="font-bold">🔒 Eltern</span>
        <form action={parentLogout}>
          <button type="submit" className="text-sm text-ink-muted underline">
            Sperren
          </button>
        </form>
      </header>
      <main className="flex flex-col gap-2 p-2 xs:gap-3 xs:p-3">
        <ParentNav />
        {children}
      </main>
    </div>
  );
}
