"use client";

type ChipProps = { on: boolean; onClick: () => void; children: React.ReactNode };

export function Chip({ on, onClick, children }: ChipProps) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

type Option = { key: string; emoji: string; label: string; blurb: string };

export function OptionCards<T extends Option>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: string;
  onChange: (key: T["key"]) => void;
  label: string;
}) {
  return (
    <div className="cards" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} type="button" className="oc" aria-pressed={value === o.key} onClick={() => onChange(o.key)}>
          <span className="thumb" aria-hidden>
            {o.emoji}
          </span>
          <b>
            {o.label}
            {value === o.key ? " ✓" : ""}
          </b>
          <small>{o.blurb}</small>
        </button>
      ))}
    </div>
  );
}

export function Field({
  id,
  label,
  hint,
  ...input
}: { id: string; label: React.ReactNode; hint?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="lab" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="field" {...input} />
      {hint && (
        <p className="hint" style={{ marginTop: 6 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function toggle<T>(arr: readonly T[], x: T, order?: readonly T[]): T[] {
  const next = arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x];
  return order ? order.filter((y) => next.includes(y)) : next;
}
