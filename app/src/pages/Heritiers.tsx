import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Baby, BookOpenText, Heart, Info, Network, TriangleAlert, UserPlus, Users, X } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { devolution, valoriser, type FamilleDefunt, type OptionDDV, type OptionLegale, type Souche } from '../lib/devolution';
import { uid } from '../lib/store';
import { tauxUsufruit } from '../lib/succession';

const nouvelleSouche = (nom: string): Souche => ({ id: uid(), nom, vivant: true, commun: true, representants: 1 });

export default function Heritiers() {
  const nav = useNavigate();
  const [actifNet, setActifNet] = useState(400000);
  const [f, setF] = useState<FamilleDefunt>({
    conjoint: true,
    ageConjoint: 72,
    enfants: [nouvelleSouche('Enfant 1'), nouvelleSouche('Enfant 2')],
    pere: false,
    mere: false,
    freresSoeurs: [],
    donationEntreEpoux: false,
    optionLegale: 'usufruit',
    optionDDV: 'usufruit',
  });
  const set = <K extends keyof FamilleDefunt>(k: K, v: FamilleDefunt[K]) => setF((x) => ({ ...x, [k]: v }));
  const r = useMemo(() => devolution(f), [f]);
  const parts = useMemo(() => valoriser(r, actifNet, f.ageConjoint), [r, actifNet, f.ageConjoint]);
  const aEnfants = f.enfants.some((e) => e.vivant || e.representants > 0);

  const versDroits = () => {
    nav('/succession', {
      state: {
        actifBrut: actifNet,
        passif: 0,
        benefs: parts.map((h) => ({ nom: h.nom, lien: h.lien, quotePart: Math.round(h.pourcentage * 10000) / 10000, fractionAbattement: h.fractionAbattement })),
      },
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Qui hérite ?"
        description="Répartition de la succession selon la loi, à partir de la composition de la famille du défunt."
      />

      <div className="split">
        <div className="stack">
          <div className="card">
            <CardHead icon={Heart} ton="gold" titre="Conjoint" />
            <div className="form">
              <label className="check full">
                <input type="checkbox" checked={f.conjoint} onChange={(e) => set('conjoint', e.target.checked)} />
                <span>Le défunt laisse un conjoint survivant <span className="hint">(marié et non divorcé ; le partenaire de PACS n'hérite pas sans testament)</span></span>
              </label>
              {f.conjoint && (
                <>
                  <ChampNombre label="Âge du conjoint" value={f.ageConjoint} onChange={(v) => set('ageConjoint', v)} suffixe="ans" hint={`Usufruit évalué à ${tauxUsufruit(f.ageConjoint)} % (art. 669 CGI)`} />
                  {aEnfants && (
                    <label className="check full">
                      <input type="checkbox" checked={f.donationEntreEpoux} onChange={(e) => set('donationEntreEpoux', e.target.checked)} />
                      <span>Donation entre époux (donation au dernier vivant)</span>
                    </label>
                  )}
                  {aEnfants && f.donationEntreEpoux && (
                    <label className="full">Option choisie par le conjoint
                      <select value={f.optionDDV} onChange={(e) => set('optionDDV', e.target.value as OptionDDV)}>
                        <option value="usufruit">Totalité en usufruit</option>
                        <option value="quartUsufruit">1/4 en pleine propriété et 3/4 en usufruit</option>
                        <option value="quotite">Quotité disponible en pleine propriété</option>
                      </select>
                    </label>
                  )}
                  {aEnfants && !f.donationEntreEpoux && (
                    <label className="full">
                      Option légale du conjoint
                      <Segmented<OptionLegale>
                        value={r.optionConjointOuverte ? f.optionLegale : 'quart'}
                        onChange={(v) => set('optionLegale', v)}
                        options={[
                          { value: 'usufruit', label: 'Usufruit de tout' },
                          { value: 'quart', label: '1/4 en pleine propriété' },
                        ]}
                      />
                      {!r.optionConjointOuverte && <span className="hint">Option impossible : au moins un enfant n'est pas commun aux deux époux.</span>}
                    </label>
                  )}
                </>
              )}
            </div>
          </div>

          <SoucheListe
            titre="Enfants du défunt"
            icone={Baby}
            souches={f.enfants}
            onChange={(v) => set('enfants', v)}
            prefixe="Enfant"
            avecCommun={f.conjoint}
            libelleRepresentants="petits-enfants"
          />

          {!aEnfants && (
            <>
              <div className="card">
                <CardHead icon={Users} titre="Parents" />
                <div className="form">
                  <label className="check"><input type="checkbox" checked={f.pere} onChange={(e) => set('pere', e.target.checked)} /><span>Le père est vivant</span></label>
                  <label className="check"><input type="checkbox" checked={f.mere} onChange={(e) => set('mere', e.target.checked)} /><span>La mère est vivante</span></label>
                </div>
              </div>
              {!f.conjoint && (
                <SoucheListe titre="Frères et sœurs" icone={Network} souches={f.freresSoeurs} onChange={(v) => set('freresSoeurs', v)} prefixe="Frère / sœur" libelleRepresentants="neveux et nièces" />
              )}
            </>
          )}

          <div className="card">
            <ChampNombre label="Actif net de succession (facultatif)" value={actifNet} onChange={setActifNet} suffixe="€" step={1000} hint="Pour estimer la valeur reçue par chacun" />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <CardHead icon={BookOpenText} titre="Répartition légale" sousTitre={`${r.heritiers.length} héritier(s)`} />
            {r.heritiers.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Héritier</th>
                      <th>Droits reçus</th>
                      <th className="num">Valeur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parts.map((h, i) => (
                      <tr key={i}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{h.nom}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--faint)' }}>{h.qualite}</div>
                        </td>
                        <td>
                          <div className="row" style={{ gap: 4 }}>
                            {!h.pp.nul && <span className="badge accent nodot">{h.pp.toString()} en pleine propriété</span>}
                            {!h.us.nul && <span className="badge gold nodot">{h.us.toString() === '1' ? 'Totalité' : h.us.toString()} en usufruit</span>}
                            {!h.np.nul && <span className="badge nodot">{h.np.toString()} en nue-propriété</span>}
                          </div>
                        </td>
                        <td className="num">
                          {euros(h.valeur)}
                          <div style={{ fontSize: '0.75rem', color: 'var(--faint)' }}>{pct(Math.round(h.pourcentage * 100) / 100)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {r.restant && (
              <div className="callout warn" style={{ marginTop: 12 }}>
                <TriangleAlert size={16} />
                <span><strong>{r.restant.fraction.toString()} non attribué :</strong> {r.restant.explication}</span>
              </div>
            )}
            {r.quotiteDisponible && (
              <p className="note">
                Réserve héréditaire des enfants : <strong>{r.reserve!.toString()}</strong> · quotité disponible : <strong>{r.quotiteDisponible.toString()}</strong> (art. 913 C. civ.).
              </p>
            )}
            {r.heritiers.length > 0 && (
              <button className="primary" style={{ marginTop: 14 }} onClick={versDroits}>
                Calculer les droits de succession <ArrowRight size={16} />
              </button>
            )}
          </div>

          <div className="card">
            <CardHead icon={Info} titre="Explications" />
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
              {r.explications.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
            {r.avertissements.map((a, i) => (
              <div key={i} className="callout warn" style={{ marginTop: 10, fontSize: '0.84rem' }}><TriangleAlert size={15} /><span>{a}</span></div>
            ))}
          </div>

          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              Répartition légale sans testament (hors donation entre époux). Non gérés : grands-parents et cousins, demi-frères et demi-sœurs,
              droit de retour, legs, renonciation d'un héritier, rapport et réduction des donations.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

function SoucheListe(props: {
  titre: string;
  icone: typeof Baby;
  souches: Souche[];
  onChange: (s: Souche[]) => void;
  prefixe: string;
  avecCommun?: boolean;
  libelleRepresentants: string;
}) {
  const maj = (id: string, c: Partial<Souche>) => props.onChange(props.souches.map((s) => (s.id === id ? { ...s, ...c } : s)));
  return (
    <div className="card">
      <CardHead
        icon={props.icone}
        titre={props.titre}
        actions={<button className="petit" onClick={() => props.onChange([...props.souches, nouvelleSouche(`${props.prefixe} ${props.souches.length + 1}`)])}><UserPlus size={15} />Ajouter</button>}
      />
      {props.souches.length === 0 ? (
        <p style={{ color: 'var(--faint)', fontSize: '0.88rem', margin: 0 }}>Aucun.</p>
      ) : (
        <div className="checklist">
          {props.souches.map((s) => (
            <div key={s.id} className="checklist-item" style={{ flexWrap: 'wrap', gap: 10 }}>
              <input value={s.nom} onChange={(e) => maj(s.id, { nom: e.target.value })} aria-label="Nom" style={{ flex: '1 1 140px' }} />
              <select value={s.vivant ? 'vivant' : 'decede'} onChange={(e) => maj(s.id, { vivant: e.target.value === 'vivant' })} style={{ width: 'auto' }} aria-label="Vivant ou décédé">
                <option value="vivant">Vivant</option>
                <option value="decede">Décédé avant le défunt</option>
              </select>
              {!s.vivant && (
                <div style={{ width: 120 }} title={`Nombre de ${props.libelleRepresentants}`}>
                  <ChampNombre value={s.representants} onChange={(v) => maj(s.id, { representants: Math.floor(v) })} suffixe="pers."  ariaLabel={`Nombre de ${props.libelleRepresentants}`} />
                </div>
              )}
              {props.avecCommun && (
                <label className="check" style={{ fontSize: '0.84rem' }}>
                  <input type="checkbox" checked={s.commun} onChange={(e) => maj(s.id, { commun: e.target.checked })} />
                  <span>Commun aux deux époux</span>
                </label>
              )}
              <button className="ghost icone" onClick={() => props.onChange(props.souches.filter((x) => x.id !== s.id))} aria-label="Retirer"><X size={15} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
