import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Baby, BookOpenText, FileSignature, Heart, Info, Network, TreePine, TriangleAlert, UserPlus, Users, X } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import {
  devolution,
  valoriser,
  type EtatSouche,
  type FamilleDefunt,
  type OptionDDV,
  type OptionLegale,
  type ParentsBranche,
  type Souche,
} from '../lib/devolution';
import { uid } from '../lib/store';
import { tauxUsufruit, type Lien } from '../lib/succession';

const nouvelleSouche = (nom: string): Souche => ({ id: uid(), nom, etat: 'vivant', commun: true, representants: 1 });
const BRANCHE_VIDE: ParentsBranche = { nombre: 0, degre: 2 };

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
    ascendantsPaternels: BRANCHE_VIDE,
    ascendantsMaternels: BRANCHE_VIDE,
    collaterauxPaternels: { nombre: 0, degre: 3 },
    collaterauxMaternels: { nombre: 0, degre: 3 },
    legs: { actif: false, beneficiaire: 'Partenaire de PACS', lien: 'conjoint', pourcentageQD: 100 },
  });
  const set = <K extends keyof FamilleDefunt>(k: K, v: FamilleDefunt[K]) => setF((x) => ({ ...x, [k]: v }));
  const r = useMemo(() => devolution(f), [f]);
  const parts = useMemo(() => valoriser(r, actifNet, f.ageConjoint), [r, actifNet, f.ageConjoint]);

  const utile = (s: Souche) => s.etat === 'vivant' || s.representants > 0;
  const aEnfants = f.enfants.some(utile);
  const aFreres = f.freresSoeurs.some(utile);
  const nbParents = (f.pere ? 1 : 0) + (f.mere ? 1 : 0);
  const voirAscendants = !aEnfants && !f.conjoint && !aFreres && nbParents < 2;
  const aAscendants = (f.ascendantsPaternels?.nombre ?? 0) > 0 || (f.ascendantsMaternels?.nombre ?? 0) > 0;
  const voirCollateraux = !aEnfants && !f.conjoint && !aFreres && nbParents === 0 && !aAscendants;
  const legs = f.legs!;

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
      <PageHeader eyebrow="Calculs" titre="Qui hérite ?" description="Répartition de la succession selon la loi, à partir de la composition de la famille du défunt." />

      <div className="split">
        <div className="stack">
          <div className="card">
            <CardHead icon={Heart} ton="gold" titre="Conjoint" />
            <div className="form">
              <label className="check full">
                <input type="checkbox" checked={f.conjoint} onChange={(e) => set('conjoint', e.target.checked)} />
                <span>Le défunt laisse un conjoint survivant <span className="hint">(marié et non divorcé ; le partenaire de PACS n'hérite que par testament : voir « Testament » plus bas)</span></span>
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
                        <option value="cantonnement">Cantonnement : usufruit d'une partie seulement</option>
                      </select>
                    </label>
                  )}
                  {aEnfants && f.donationEntreEpoux && f.optionDDV === 'cantonnement' && (
                    <ChampNombre label="Part recueillie en usufruit" value={f.cantonnementPct ?? 25} onChange={(v) => set('cantonnementPct', Math.min(100, v))} suffixe="%" hint="25 % = 1/4 en usufruit (art. 1094-1 al. 3 C. civ.)" />
                  )}
                  {aEnfants && !f.donationEntreEpoux && (
                    <label className="full">
                      Option légale du conjoint
                      <Segmented<OptionLegale>
                        value={r.optionConjointOuverte ? f.optionLegale : 'quart'}
                        onChange={(v) => set('optionLegale', v)}
                        options={[{ value: 'usufruit', label: 'Usufruit de tout' }, { value: 'quart', label: '1/4 en pleine propriété' }]}
                      />
                      {!r.optionConjointOuverte && <span className="hint">Option impossible : au moins un enfant n'est pas commun aux deux époux.</span>}
                    </label>
                  )}
                </>
              )}
            </div>
          </div>

          <SoucheListe titre="Enfants du défunt" icone={Baby} souches={f.enfants} onChange={(v) => set('enfants', v)} prefixe="Enfant" avecCommun={f.conjoint} libelleRepresentants="petits-enfants" />

          {!aEnfants && (
            <div className="card">
              <CardHead icon={Users} titre="Parents" />
              <div className="form">
                <label className="check"><input type="checkbox" checked={f.pere} onChange={(e) => set('pere', e.target.checked)} /><span>Le père est vivant</span></label>
                <label className="check"><input type="checkbox" checked={f.mere} onChange={(e) => set('mere', e.target.checked)} /><span>La mère est vivante</span></label>
              </div>
            </div>
          )}
          {!aEnfants && !f.conjoint && (
            <SoucheListe
              titre="Frères et sœurs"
              sousTitre="Y compris demi-frères et demi-sœurs (parts égales)"
              icone={Network}
              souches={f.freresSoeurs}
              onChange={(v) => set('freresSoeurs', v)}
              prefixe="Frère / sœur"
              libelleRepresentants="neveux et nièces"
            />
          )}

          {voirAscendants && (
            <div className="card">
              <CardHead icon={TreePine} titre="Grands-parents" sousTitre={nbParents === 1 ? `Seuls comptent ceux de la branche ${f.pere ? 'maternelle' : 'paternelle'}` : 'Ascendants les plus proches de chaque branche'} />
              <div className="form">
                {(nbParents === 0 || f.mere) && <BrancheAscendants titre="Branche paternelle" valeur={f.ascendantsPaternels!} onChange={(v) => set('ascendantsPaternels', v)} />}
                {(nbParents === 0 || f.pere) && <BrancheAscendants titre="Branche maternelle" valeur={f.ascendantsMaternels!} onChange={(v) => set('ascendantsMaternels', v)} />}
              </div>
            </div>
          )}

          {voirCollateraux && (
            <div className="card">
              <CardHead icon={TreePine} titre="Oncles, tantes, cousins" sousTitre="Collatéraux les plus proches de chaque branche, jusqu'au 6e degré" />
              <div className="form">
                <BrancheCollateraux titre="Branche paternelle" valeur={f.collaterauxPaternels!} onChange={(v) => set('collaterauxPaternels', v)} />
                <BrancheCollateraux titre="Branche maternelle" valeur={f.collaterauxMaternels!} onChange={(v) => set('collaterauxMaternels', v)} />
              </div>
            </div>
          )}

          <div className="card">
            <CardHead icon={FileSignature} titre="Testament" sousTitre="Facultatif" />
            <div className="form">
              <label className="check full">
                <input type="checkbox" checked={legs.actif} onChange={(e) => set('legs', { ...legs, actif: e.target.checked })} />
                <span>Le défunt a légué tout ou partie de la quotité disponible</span>
              </label>
              {legs.actif && (
                <>
                  <label>Bénéficiaire<input value={legs.beneficiaire} onChange={(e) => set('legs', { ...legs, beneficiaire: e.target.value })} /></label>
                  <label>Lien avec le défunt
                    <select value={legs.lien} onChange={(e) => set('legs', { ...legs, lien: e.target.value as Lien })}>
                      <option value="conjoint">Partenaire de PACS (exonéré)</option>
                      <option value="tiers">Concubin, ami ou autre non-parent (60 %)</option>
                      <option value="neveuNiece">Neveu ou nièce (55 %)</option>
                      <option value="parent4eDegre">Autre parent jusqu'au 4e degré (55 %)</option>
                      <option value="petitEnfant">Petit-enfant</option>
                    </select>
                  </label>
                  <ChampNombre label="Part de la quotité disponible léguée" value={legs.pourcentageQD} onChange={(v) => set('legs', { ...legs, pourcentageQD: Math.min(100, v) })} suffixe="%" hint="100 % = toute la quotité disponible" />
                </>
              )}
            </div>
          </div>

          <div className="card">
            <ChampNombre label="Actif net de succession (facultatif)" value={actifNet} onChange={setActifNet} suffixe="€" step={1000} hint="Pour estimer la valeur reçue par chacun" />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <CardHead icon={BookOpenText} titre="Répartition" sousTitre={`${r.heritiers.length} bénéficiaire(s)`} />
            {r.heritiers.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Héritier</th><th>Droits reçus</th><th className="num">Valeur</th></tr>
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
                Réserve héréditaire : <strong>{r.reserve!.toString()}</strong> · quotité disponible : <strong>{r.quotiteDisponible.toString()}</strong> (art. 913 et 914-1 C. civ.).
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
              Non gérés : droit de retour, rapport et réduction des donations antérieures, testament comportant plusieurs legs, imputation des
              libéralités sur les droits du conjoint. Successions ouvertes depuis le 1er juillet 2002.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

function BrancheAscendants(props: { titre: string; valeur: ParentsBranche; onChange: (v: ParentsBranche) => void }) {
  const gp = props.valeur.degre === 2 ? props.valeur.nombre : 0;
  const agp = props.valeur.degre === 3 ? props.valeur.nombre : 0;
  return (
    <div className="full" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
      <div style={{ gridColumn: '1 / -1', fontWeight: 600, fontSize: '0.85rem' }}>{props.titre}</div>
      <label>Grands-parents vivants
        <select value={gp} onChange={(e) => props.onChange({ nombre: Number(e.target.value), degre: 2 })}>
          {[0, 1, 2].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {gp === 0 && (
        <label>Arrière-grands-parents vivants
          <select value={agp} onChange={(e) => props.onChange({ nombre: Number(e.target.value), degre: 3 })}>
            {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

function BrancheCollateraux(props: { titre: string; valeur: ParentsBranche; onChange: (v: ParentsBranche) => void }) {
  return (
    <div className="full" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
      <div style={{ gridColumn: '1 / -1', fontWeight: 600, fontSize: '0.85rem' }}>{props.titre}</div>
      <label>Parents les plus proches
        <select value={props.valeur.degre} onChange={(e) => props.onChange({ ...props.valeur, degre: Number(e.target.value) })}>
          <option value={3}>Oncles et tantes (3e degré)</option>
          <option value={4}>Cousins germains, grands-oncles (4e)</option>
          <option value={5}>Enfants de cousins germains (5e)</option>
          <option value={6}>Cousins issus de germains (6e)</option>
        </select>
      </label>
      <ChampNombre label="Nombre" value={props.valeur.nombre} onChange={(v) => props.onChange({ ...props.valeur, nombre: Math.floor(v) })} suffixe="pers." />
    </div>
  );
}

function SoucheListe(props: {
  titre: string;
  sousTitre?: string;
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
        sousTitre={props.sousTitre}
        actions={<button className="petit" onClick={() => props.onChange([...props.souches, nouvelleSouche(`${props.prefixe} ${props.souches.length + 1}`)])}><UserPlus size={15} />Ajouter</button>}
      />
      {props.souches.length === 0 ? (
        <p style={{ color: 'var(--faint)', fontSize: '0.88rem', margin: 0 }}>Aucun.</p>
      ) : (
        <div className="checklist">
          {props.souches.map((s) => (
            <div key={s.id} className="checklist-item" style={{ flexWrap: 'wrap', gap: 10 }}>
              <input value={s.nom} onChange={(e) => maj(s.id, { nom: e.target.value })} aria-label="Nom" style={{ flex: '1 1 140px' }} />
              <select value={s.etat} onChange={(e) => maj(s.id, { etat: e.target.value as EtatSouche })} style={{ width: 'auto' }} aria-label="Situation">
                <option value="vivant">Vivant, accepte</option>
                <option value="predecede">Décédé avant le défunt</option>
                <option value="renonce">Renonce à la succession</option>
              </select>
              {s.etat !== 'vivant' && (
                <div style={{ width: 120 }} title={`Nombre de ${props.libelleRepresentants} qui le représentent`}>
                  <ChampNombre value={s.representants} onChange={(v) => maj(s.id, { representants: Math.floor(v) })} suffixe="pers." ariaLabel={`Nombre de ${props.libelleRepresentants}`} />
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
