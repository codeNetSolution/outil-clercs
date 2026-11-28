import { useEffect, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { STATUTS, type Statut } from '../lib/store';

export function PageHeader(props: { eyebrow?: ReactNode; titre: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="titres">
        {props.eyebrow && <div className="eyebrow">{props.eyebrow}</div>}
        <h1>{props.titre}</h1>
        {props.description && <p className="description">{props.description}</p>}
      </div>
      {props.actions && <div className="actions">{props.actions}</div>}
    </header>
  );
}

type Ton = 'accent' | 'gold' | 'ok' | 'warn';

export function CardHead(props: { icon?: LucideIcon; ton?: Ton; titre: ReactNode; sousTitre?: ReactNode; actions?: ReactNode }) {
  const Icon = props.icon;
  return (
    <div className="card-head">
      {Icon && (
        <div className={`chip-icon ${props.ton && props.ton !== 'accent' ? props.ton : ''}`}>
          <Icon size={18} strokeWidth={2} />
        </div>
      )}
      <div>
        <h2>{props.titre}</h2>
        {props.sousTitre && <p>{props.sousTitre}</p>}
      </div>
      <div className="spacer" />
      {props.actions}
    </div>
  );
}

export function Stat(props: { icon: LucideIcon; ton?: Ton; label: ReactNode; valeur: ReactNode; hint?: ReactNode }) {
  const Icon = props.icon;
  return (
    <div className="card stat">
      <div className={`chip-icon ${props.ton && props.ton !== 'accent' ? props.ton : ''}`}>
        <Icon size={18} />
      </div>
      <div>
        <div className="stat-label">{props.label}</div>
        <div className="stat-value">{props.valeur}</div>
        {props.hint && <div className="stat-hint">{props.hint}</div>}
      </div>
    </div>
  );
}

export function Vide(props: { icon: LucideIcon; titre: ReactNode; texte?: ReactNode; action?: ReactNode }) {
  const Icon = props.icon;
  return (
    <div className="empty">
      <div className="chip-icon"><Icon size={22} /></div>
      <strong>{props.titre}</strong>
      {props.texte && <p>{props.texte}</p>}
      {props.action}
    </div>
  );
}

export function Segmented<T extends string>(props: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: LucideIcon }[];
  auto?: boolean;
}) {
  return (
    <div className={`segmented ${props.auto ? 'auto' : ''}`} role="tablist">
      {props.options.map((o) => {
        const Icon = o.icon;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={props.value === o.value} className={props.value === o.value ? 'on' : ''} onClick={() => props.onChange(o.value)}>
            {Icon && <Icon size={15} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const TON_STATUT: Record<Statut, string> = {
  ouvert: 'accent',
  en_attente_pieces: 'warn',
  pret_signature: 'gold',
  signe: 'ok',
  clos: '',
};

export function BadgeStatut({ statut }: { statut: Statut }) {
  return <span className={`badge ${TON_STATUT[statut]}`}>{STATUTS[statut]}</span>;
}

export function Progression({ valeur, total }: { valeur: number; total: number }) {
  const pct = total ? Math.round((valeur / total) * 100) : 0;
  return (
    <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }} title={`${valeur} sur ${total}`}>
      <div className={`progress ${pct === 100 ? 'ok' : ''}`} style={{ flex: 1 }}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>{valeur}/{total}</span>
    </div>
  );
}

export const initiales = (prenoms: string, nom: string) =>
  ((prenoms.trim()[0] ?? '') + (nom.trim()[0] ?? '')).toUpperCase() || '?';

export type Theme = 'auto' | 'light' | 'dark';

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('notariat.theme') as Theme) || 'auto';
    } catch {
      return 'auto';
    }
  });
  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('notariat.theme', theme);
    } catch {
      /* préférence non mémorisée */
    }
  }, [theme]);
  return [theme, setTheme];
}
