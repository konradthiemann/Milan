import Link from "next/link";

import { parentLogin } from "@/app/actions";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";

export default function ParentLoginPage({ searchParams }: { searchParams: FlashParams }): JSX.Element {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-4">
      <div className="text-center">
        <div className="text-5xl">🔒</div>
        <h1 className="mt-2 text-xl font-bold">Elternbereich</h1>
      </div>
      <Flash err={searchParams.err} />
      <form action={parentLogin} className="card flex flex-col gap-3">
        <div>
          <label className="label" htmlFor="password">Eltern-Passwort</label>
          <input id="password" name="password" type="password" autoComplete="off" className="field" required autoFocus />
        </div>
        <SubmitButton>Entsperren</SubmitButton>
      </form>
      <Link href="/" className="text-center text-sm text-ink-muted underline">
        Zurück
      </Link>
    </main>
  );
}
