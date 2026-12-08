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
          <label key={c.key} className={reason ? "opacity-40" : ""} title={reason}>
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
              className="flex min-h-[3.75rem] flex-col items-center justify-center rounded-field border-2 border-line bg-surface px-0.5 text-center text-xs font-semibold leading-tight peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:ring-2 peer-focus-visible:ring-brand"
            >
              <span className="text-xl leading-tight">{c.icon}</span>
              {c.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
