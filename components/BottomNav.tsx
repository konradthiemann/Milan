"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Heute", icon: "🏠" },
  { href: "/timer", label: "Timer", icon: "⏱️" },
  { href: "/eintragen", label: "Eintragen", icon: "➕" },
  { href: "/woche", label: "Woche", icon: "📅" },
  { href: "/mehr", label: "Mehr", icon: "☰" }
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
                className={`flex min-h-[52px] flex-col items-center justify-center text-[11px] font-semibold ${
                  active ? "text-brand" : "text-ink-muted"
                }`}
              >
                <span className="text-lg leading-none">{item.icon}</span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
