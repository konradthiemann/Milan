import Link from "next/link";

import { logout } from "@/app/actions";

const LINKS = [
  { href: "/kalender", label: "Kalender", icon: "🗓️" },
  { href: "/tagebuch", label: "Tagebuch", icon: "📓" },
  { href: "/regeln", label: "Meine Regeln", icon: "📜" },
  { href: "/eltern", label: "Elternbereich", icon: "🔒" }
];

export default function MorePage(): JSX.Element {
  return (
    <>
      <h1 className="h1">Mehr</h1>
      <ul className="card flex flex-col divide-y divide-line p-0">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex min-h-[3.25rem] items-center gap-3 px-3 font-semibold">
              <span className="text-xl">{l.icon}</span>
              {l.label}
              <span className="ml-auto text-ink-faint">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <form action={logout}>
        <button type="submit" className="btn-secondary w-full">
          Abmelden
        </button>
      </form>
    </>
  );
}
