import { useMemo } from 'react';
import { CalendarCheck2, CalendarPlus, CornerDownRight, Info } from 'lucide-react';
import { ChampNombre } from './Champ';
import {
  delaisSuccession,
  delaisVente,
  ENTREES_SUCCESSION_DEFAUT,
  ENTREES_VENTE_DEFAUT,
  fr,
  ZONES,
  type ZoneCalendrier,
  type DelaiCalcule,
  type EntreesSuccession,
  type EntreesVente,
} from '../lib/delais';

export type TypeDelais = 'vente' | 'succession';

export interface ParametresDelais {
  vente?: EntreesVente;
  succession?: EntreesSuccession;
}

export function calculerDelais(type: TypeDelais, p: ParametresDelais): DelaiCalcule[] {
  return type === 'vente' ? delaisVente(p.vente ?? ENTREES_VENTE_DEFAUT) : delaisSuccession(p.succession ?? ENTREES_SUCCESSION_DEFAUT);
}

/** Formulaire de dates + chronologie des délais calculés. */
export default function GenerateurDelais(props: {
  type: TypeDelais;
  valeur: ParametresDelais;
  onChange: (v: ParametresDelais) => void;
  onAjouter?: (delais: DelaiCalcule[]) => void;
  libelleAjouter?: string;
}) {
  const vente = props.valeur.vente ?? ENTREES_VENTE_DEFAUT;
  const succ = props.valeur.succession ?? ENTREES_SUCCESSION_DEFAUT;
  const delais = useMemo(() => calculerDelais(props.type, props.valeur), [props.type, props.valeur]);
  const majVente = (c: Partial<EntreesVente>) => props.onChange({ ...props.valeur, vente: { ...vente, ...c } });
  const majSucc = (c: Partial<EntreesSuccession>) => props.onChange({ ...props.valeur, succession: { ...succ, ...c } });
  const aujourdhui = new Date().toISOString().slice(0, 10);

  return (
    <div className="split" style={{ gap: 24 }}>
      <div className="form" style={{ alignContent: 'start' }}>
        {props.type === 'vente' ? (
          <>
            <label>Signature de l'avant-contrat<input type="date" value={vente.dateCompromis} onChange={(e) => majVente({ dateCompromis: e.target.value })} /></label>
            <ChampNombre label="Délai pour obtenir le prêt" value={vente.joursPret} onChange={(v) => majVente({ joursPret: v })} suffixe="jours" hint="Selon la clause du compromis" />
            <label className="full">
              Première présentation de la notification à l'acquéreur
              <input type="date" value={vente.datePresentationSRU} onChange={(e) => majVente({ datePresentationSRU: e.target.value })} />
              <span className="hint">Date de première présentation de la lettre recommandée, ou de remise en main propre</span>
            </label>
            <label>Réception de la DIA en mairie<input type="date" value={vente.dateReceptionDIA} onChange={(e) => majVente({ dateReceptionDIA: e.target.value })} /></label>
            <label>Signature de l'acte prévue au plus tard le<input type="date" value={vente.dateSignaturePrevue} onChange={(e) => majVente({ dateSignaturePrevue: e.target.value })} /></label>
          </>
        ) : (
          <>
            <label className="full">Date du décès<input type="date" value={succ.dateDeces} onChange={(e) => majSucc({ dateDeces: e.target.value })} /></label>
            <label className="check full">
              <input type="checkbox" checked={succ.decesEnMetropole} onChange={(e) => majSucc({ decesEnMetropole: e.target.checked })} />
              <span>Décès survenu en France métropolitaine <span className="hint">(sinon, délai de déclaration de 12 mois)</span></span>
            </label>
          </>
        )}
        <label className="full">
          Calendrier des jours fériés
          <select
            value={(props.type === 'vente' ? vente.zone : succ.zone) ?? 'national'}
            onChange={(e) => (props.type === 'vente' ? majVente({ zone: e.target.value as ZoneCalendrier }) : majSucc({ zone: e.target.value as ZoneCalendrier }))}
          >
            {ZONES.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
          </select>
          <span className="hint">Pour le report d'une échéance tombant un jour férié local</span>
        </label>
        <div className="callout full" style={{ fontSize: '0.8rem' }}>
          <Info size={15} />
          <span>Délais calculés selon les textes cités. Les clauses particulières de l'avant-contrat ne sont pas prises en compte : vérifiez les dates avant de les communiquer.</span>
        </div>
      </div>

      <div>
        {delais.length === 0 ? (
          <div className="empty">
            <div className="chip-icon"><CalendarCheck2 size={22} /></div>
            <strong>Saisissez une date</strong>
            <p>Les délais apparaîtront ici au fur et à mesure.</p>
          </div>
        ) : (
          <>
            <ol className="timeline">
              {delais.map((d) => (
                <li key={d.cle} className={d.date < aujourdhui ? 'passe' : ''}>
                  <div className="timeline-date">{fr(d.date)}</div>
                  <div className="timeline-titre">{d.libelle}</div>
                  <div className="timeline-detail">{d.base}</div>
                  {d.proroge && <div className="timeline-detail" style={{ color: 'var(--warn)' }}><CornerDownRight size={12} style={{ verticalAlign: -1 }} /> {d.proroge}</div>}
                  {d.remarque && <div className="timeline-detail" style={{ color: 'var(--warn)' }}>⚠ {d.remarque}</div>}
                  <div className="timeline-ref">{d.reference}</div>
                </li>
              ))}
            </ol>
            {props.onAjouter && (
              <button className="primary" style={{ marginTop: 8 }} onClick={() => props.onAjouter!(delais)}>
                <CalendarPlus size={16} />{props.libelleAjouter ?? 'Ajouter aux échéances'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
