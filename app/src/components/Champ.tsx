import type { ReactNode } from 'react';

/** Champ numérique (euros, %, années) qui renvoie toujours un nombre. */
export function ChampNombre(props: {
  label?: ReactNode;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  suffixe?: string;
  className?: string;
  hint?: ReactNode;
  ariaLabel?: string;
}) {
  const champ = (
    <div className="affix">
      <input
        type="number"
        inputMode="decimal"
        step={props.step ?? 1}
        min={0}
        aria-label={props.ariaLabel}
        value={Number.isFinite(props.value) ? props.value : 0}
        onChange={(e) => props.onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))}
      />
      {props.suffixe && <span>{props.suffixe}</span>}
    </div>
  );
  if (!props.label) return champ;
  return (
    <label className={props.className}>
      {props.label}
      {champ}
      {props.hint && <span className="hint">{props.hint}</span>}
    </label>
  );
}
