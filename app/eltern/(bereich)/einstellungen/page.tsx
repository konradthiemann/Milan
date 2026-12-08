import { saveAccount, saveSettings } from "@/app/eltern/actions";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { getOrBootstrapAccount } from "@/lib/account";
import { getSettings } from "@/lib/data";
import type { RuleSettings } from "@/lib/rules";

const FIELDS: { key: Exclude<keyof RuleSettings, "trackingStartWeek">; label: string }[] = [
  { key: "weeklyScreenMin", label: "Bildschirm pro Woche" },
  { key: "dailyScreenMin", label: "Bildschirm pro Tag" },
  { key: "playdateHomeMin", label: "Verabredung zu Hause" },
  { key: "atFriendsMin", label: "Bei Freunden" },
  { key: "jointDayExtraMin", label: "Extra an gemeinsamen Tagen" },
  { key: "audioBreakAfterMin", label: "Hörpause nach" },
  { key: "audioBreakMin", label: "Hörpause Dauer" },
  { key: "afterSchoolBlockMin", label: "Sperre nach Schule" },
  { key: "beforeBedBlockMin", label: "Sperre vor Schlafen" },
  { key: "afterWakeBlockMin", label: "Sperre nach Aufstehen" },
  { key: "weeklySportGoalMin", label: "Sport pro Woche" },
  { key: "weeklyReadingGoalMin", label: "Lesen pro Woche" },
  { key: "missedGoalPenaltyMin", label: "Kürzung bei verfehltem Ziel" }
];

export default async function SettingsPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const [settings, account] = await Promise.all([getSettings(), getOrBootstrapAccount()]);
  return (
    <>
      <Flash {...searchParams} />
      <form action={saveSettings} className="card flex flex-col gap-2">
        <h2 className="h2">Regeln (Minuten)</h2>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className="text-xs text-ink-muted">
              {f.label}
              <input name={f.key} type="number" min={0} max={3000} defaultValue={settings[f.key]} className="field" required />
            </label>
          ))}
          <label className="xs:col-span-2 text-xs text-ink-muted">
            Wochen-Kette (Kürzung/Nachholen) zählt ab Woche
            <input name="trackingStartWeek" type="date" defaultValue={settings.trackingStartWeek ?? ""} className="field" />
          </label>
        </div>
        <SubmitButton>Speichern</SubmitButton>
      </form>

      <form action={saveAccount} className="card flex flex-col gap-2">
        <h2 className="h2">Zugang</h2>
        <p className="text-xs text-ink-muted">Leere Felder bleiben unverändert.</p>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <label className="text-xs text-ink-muted">
            Name
            <input name="childName" defaultValue={account?.childName ?? ""} className="field" />
          </label>
          <label className="text-xs text-ink-muted">
            Login-Name
            <input name="username" defaultValue={account?.username ?? ""} autoCapitalize="none" className="field" />
          </label>
          <label className="text-xs text-ink-muted">
            Neues Kind-Passwort
            <input name="childPassword" type="password" autoComplete="new-password" className="field" />
          </label>
          <label className="text-xs text-ink-muted">
            Neues Eltern-Passwort
            <input name="parentPassword" type="password" autoComplete="new-password" className="field" />
          </label>
          <label className="xs:col-span-2 text-xs text-ink-muted">
            Aktuelles Eltern-Passwort (zur Bestätigung)
            <input name="currentParentPassword" type="password" autoComplete="current-password" className="field" required />
          </label>
        </div>
        <SubmitButton>Zugang speichern</SubmitButton>
      </form>
    </>
  );
}
