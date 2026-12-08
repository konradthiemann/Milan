"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/eltern", label: "Auswertung" },
  { href: "/eltern/eintraege", label: "Einträge" },
  { href: "/eltern/kalender", label: "Kalender" },
  { href: "/eltern/strafen", label: "Strafen" },
  { href: "/eltern/einstellungen", label: "Einstellungen" }
];

export function ParentNav(): JSX.Element {
  const pathname = usePathname();
  return (
    <nav className="-mx-2 overflow-x-auto px-2 xs:-mx-3 xs:px-3">
      <ul className="flex gap-1.5 whitespace-nowrap">
        {ITEMS.map((i) => {
          const active = pathname === i.href;
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                className={`inline-flex min-h-[2.25rem] items-center rounded-full px-3 text-sm font-semibold ${
                  active ? "bg-brand text-brand-on" : "bg-surface-2 text-ink"
                }`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
