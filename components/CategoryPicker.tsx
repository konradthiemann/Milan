import { CATEGORIES, type CategoryKind } from "@/lib/categories";

interface CategoryPickerProps {
  name?: string;
  defaultValue?: string;
  kinds?: CategoryKind[];
  disabled?: Record<string, string>;
}

/** Reine CSS-Auswahl (Radio + peer) — kein Client-JS noetig. */
export function CategoryPicker({ name = "category", defaultValue, kinds, disabled = {} }: CategoryPickerProps): JSX.Element {
  const list = kinds ? CATEGORIES.filter((c) => kinds.includes(c.kind)) : CATEGORIES;
  return (
    <div className="grid grid-cols-3 gap-1.5 xs:gap-2">
      {list.map((c, i) => {
        const reason = disabled[c.key];
        return (
          <label key={c.key} className={reason ? "opacity-30 grayscale" : ""} title={reason}>
            <input
              type="radio"
              name={name}
              value={c.key}
              defaultChecked={defaultValue ? defaultValue === c.key : i === 0 && !reason}
              disabled={Boolean(reason)}
              className="peer sr-only"
              required
            />
            <span
              className="flex min-h-[3.25rem] xs:min-h-[3.75rem] flex-col items-center justify-center rounded-field border-2 border-[rgb(var(--cat)/0.3)] bg-[rgb(var(--cat)/0.12)] px-0.5 text-center text-xs font-extrabold leading-tight text-ink peer-checked:border-[rgb(var(--cat))] peer-checked:bg-[rgb(var(--cat)/0.45)] peer-checked:shadow-[0_0.1875rem_0_rgb(var(--cat))] peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-1"
              style={{ "--cat": `var(${c.color})` } as React.CSSProperties}
            >
              <span className="text-2xl leading-tight">{c.icon}</span>
              {c.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
