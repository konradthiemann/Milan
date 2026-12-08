import { login } from "@/app/actions";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";

export default function LoginPage({ searchParams }: { searchParams: FlashParams }): JSX.Element {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-4">
      <div className="text-center">
        <div className="mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-2 border-edge bg-accent text-4xl shadow-sticker">
          ⏱️
        </div>
        <h1 className="mt-3 text-3xl font-black">Milan</h1>
        <p className="text-sm font-semibold text-ink-muted">Meine Medienzeit</p>
      </div>
      <Flash err={searchParams.err} />
      <form action={login} className="card flex flex-col gap-3">
        <div>
          <label className="label" htmlFor="username">Name</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Passwort</label>
          <input id="password" name="password" type="password" autoComplete="current-password" className="field" required />
        </div>
        <SubmitButton>Los geht&apos;s</SubmitButton>
      </form>
    </main>
  );
}
