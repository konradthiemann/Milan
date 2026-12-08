"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Heute", short: "Heute", icon: "🏠" },
  { href: "/timer", label: "Timer", short: "Timer", icon: "⏱️" },
  { href: "/eintragen", label: "Eintragen", short: "Eintragen", icon: "✏️" },
  { href: "/woche", label: "Woche", short: "Woche", icon: "📅" },
  { href: "/mehr", label: "Mehr", short: "Mehr", icon: "☰" }
];

export function BottomNav(): JSX.Element {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-nav border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-extrabold leading-none xs:min-h-[3.75rem] xs:text-xs ${
                  active ? "text-brand" : "text-ink-muted"
                }`}
              >
                <span
                  className={`flex h-[1.75rem] w-[2.5rem] items-center justify-center rounded-full text-lg leading-none xs:h-[2rem] xs:w-[3rem] ${
                    active ? "bg-brand-soft" : ""
                  }`}
                  aria-hidden
                >
                  {item.icon}
                </span>
                <span className="max-w-full truncate px-0.5">{item.short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
