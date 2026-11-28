import { useMemo, useState } from 'react';
import { CalendarX2, ChevronRight, Home, Info, PieChart, Plus, TriangleAlert, UserPlus, Users, X } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros } from '../lib/bareme';
import { Fraction } from '../lib/fraction';
import { age, calculerQuotesParts, valoriserDetentions, type Deces, type FamilleBien, type OptionConjoint } from '../lib/quotesParts';
import { uid } from '../lib/store';

type Origine = 'commun' | 'pere' | 'mere' | 'libre';

const OPTIONS: { cle: string; label: string; valeur: OptionConjoint }[] = [
  { cle: 'usufruit', label: "Usufruit de la totalité (option légale)", valeur: { type: 'legale', option: 'usufruit' } },
  { cle: 'quart', label: '1/4 en pleine propriété (option légale)', valeur: { type: 'legale', option: 'quart' } },
  { cle: 'ddv-cantonnement', label: "Donation entre époux, cantonnement : usufruit d'une partie (1/4 par défaut)", valeur: { type: 'ddv', option: 'cantonnement', cantonnementPct: 25 } },
  { cle: 'ddv-usufruit', label: 'Donation entre époux : totalité en usufruit', valeur: { type: 'ddv', option: 'usufruit' } },
  { cle: 'ddv-quart', label: 'Donation entre époux : 1/4 en pleine propriété et 3/4 en usufruit', valeur: { type: 'ddv', option: 'quartUsufruit' } },
  { cle: 'ddv-qd', label: 'Donation entre époux : quotité disponible en pleine propriété', valeur: { type: 'ddv', option: 'quotite' } },
];
const cleOption = (o: OptionConjoint) => OPTIONS.find((x) => x.valeur.type === o.type && x.valeur.option === o.option)?.cle ?? 'usufruit';

export default function QuotesParts() {
  const [valeur, setValeur] = useState(300000);
  const [origine, setOrigine] = useState<Origine>('commun');
  const [partPere, setPartPere] = useState(50);
  const [partMere, setPartMere] = useState(50);
  const [famille, setFamille] = useState<FamilleBien>({
    pere: { id: 'pere', nom: 'Père', naissance: '1950-03-15' },
    mere: { id: 'mere', nom: 'Mère', naissance: '1953-06-20' },
    maries: true,
    enfants: [
      { id: uid(), nom: 'Enfant 1' },
      { id: uid(), nom: 'Enfant 2' },
      { id: uid(), nom: 'Enfant 3' },
    ],
  });
  const [deces, setDeces] = useState<Deces[]>([{ id: uid(), personneId: 'pere', date: '2024-01-10', optionConjoint: { type: 'legale', option: 'usufruit' } }]);

  const personnes = [famille.pere, famille.mere, ...famille.enfants];
  const initial = useMemo(() => {
    const m = new Map<string, Fraction>();
    const pct = (n: number) => new Fraction(Math.round(n * 100), 10000);
    if (origine === 'commun') { m.set('pere', new Fraction(1, 2)); m.set('mere', new Fraction(1, 2)); }
    else if (origine === 'pere') m.set('pere', Fraction.un);
    else if (origine === 'mere') m.set('mere', Fraction.un);
    else {
      if (partPere > 0) m.set('pere', pct(partPere));
      if (partMere > 0) m.set('mere', pct(partMere));
    }
    return m;
  }, [origine, partPere, partMere]);
  const partFamille = [...initial.values()].reduce((s, f) => s.plus(f), Fraction.zero);

  const etapes = useMemo(() => calculerQuotesParts(famille, initial, deces), [famille, initial, deces]);

  const majEnfant = (id: string, nom: string) => setFamille((f) => ({ ...f, enfants: f.enfants.map((e) => (e.id === id ? { ...e, nom } : e)) }));
  const majDeces = (id: string, c: Partial<Deces>) => setDeces((ds) => ds.map((d) => (d.id === id ? { ...d, ...c } : d)));
  const decedes = new Set(deces.map((d) => d.personneId));
  const prochain = personnes.find((p) => !decedes.has(p.id));

  return (
    <>
      <PageHeader
        eyebrow="Famille"
        titre="Quotes-parts d'un bien"
        description="Qui détient quoi sur un bien immobilier, en pleine propriété, usufruit et nue-propriété, après chaque décès successif dans la famille."
      />

      <div className="split">
        <div className="stack">
          <div className="card">
            <CardHead icon={Home} ton="gold" titre="Le bien" />
            <div className="form">
              <ChampNombre label="Valeur du bien" value={valeur} onChange={setValeur} suffixe="€" step={1000} hint="Facultatif, pour estimer la valeur de chaque part" />
              <label className="full">
                Le bien appartient à
                <Segmented<Origine>
                  value={origine}
                  onChange={setOrigine}
                  options={[
                    { value: 'commun', label: 'Aux deux époux (1/2 chacun)' },
                    { value: 'pere', label: `${famille.pere.nom} seul` },
                    { value: 'mere', label: `${famille.mere.nom} seule` },
                    { value: 'libre', label: 'Autre répartition' },
                  ]}
                />
              </label>
              {origine === 'libre' && (
                <>
                  <ChampNombre label={`Part de ${famille.pere.nom}`} value={partPere} onChange={(v) => setPartPere(Math.min(100, v))} suffixe="%" />
                  <ChampNombre label={`Part de ${famille.mere.nom}`} value={partMere} onChange={(v) => setPartMere(Math.min(100 - partPere, v))} suffixe="%" hint="Le reste appartient à des tiers, non suivis" />
                </>
              )}
            </div>
          </div>

          <div className="card">
            <CardHead icon={Users} titre="La famille" sousTitre="Les enfants sont supposés communs aux deux parents" />
            <div className="form">
              <label>Premier parent<input value={famille.pere.nom} onChange={(e) => setFamille((f) => ({ ...f, pere: { ...f.pere, nom: e.target.value } }))} /></label>
              <label>Né le<input type="date" value={famille.pere.naissance} onChange={(e) => setFamille((f) => ({ ...f, pere: { ...f.pere, naissance: e.target.value } }))} /></label>
              <label>Second parent<input value={famille.mere.nom} onChange={(e) => setFamille((f) => ({ ...f, mere: { ...f.mere, nom: e.target.value } }))} /></label>
              <label>Né(e) le<input type="date" value={famille.mere.naissance} onChange={(e) => setFamille((f) => ({ ...f, mere: { ...f.mere, naissance: e.target.value } }))} /></label>
              <label className="check full">
                <input type="checkbox" checked={famille.maries} onChange={(e) => setFamille((f) => ({ ...f, maries: e.target.checked }))} />
                <span>Les parents sont mariés <span className="hint">(sinon, le survivant n'hérite pas de l'autre)</span></span>
              </label>
              <div className="full">
                <div className="row" style={{ marginBottom: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Enfants ({famille.enfants.length})</span>
                  <div className="spacer" />
                  <button className="petit" onClick={() => setFamille((f) => ({ ...f, enfants: [...f.enfants, { id: uid(), nom: `Enfant ${f.enfants.length + 1}` }] }))}><UserPlus size={15} />Ajouter</button>
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {famille.enfants.map((e) => (
                    <div className="row" key={e.id} style={{ flexWrap: 'nowrap' }}>
                      <input value={e.nom} onChange={(ev) => majEnfant(e.id, ev.target.value)} aria-label="Prénom de l'enfant" />
                      <button className="ghost icone" aria-label="Retirer" onClick={() => {
                        setFamille((f) => ({ ...f, enfants: f.enfants.filter((x) => x.id !== e.id) }));
                        setDeces((ds) => ds.filter((d) => d.personneId !== e.id));
                      }}><X size={15} /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <CardHead
              icon={CalendarX2}
              titre="Décès successifs"
              sousTitre="Dans l'ordre chronologique"
              actions={prochain && (
                <button className="petit" onClick={() => setDeces((ds) => [...ds, { id: uid(), personneId: prochain.id, date: '', optionConjoint: { type: 'legale', option: 'usufruit' } }])}>
                  <Plus size={15} />Ajouter un décès
                </button>
              )}
            />
            {deces.length === 0 ? (
              <p style={{ color: 'var(--faint)', fontSize: '0.88rem', margin: 0 }}>Aucun décès : ajoutez-en un pour voir la répartition évoluer.</p>
            ) : (
              <div className="checklist">
                {deces.map((d, i) => {
                  const estParent = d.personneId === 'pere' || d.personneId === 'mere';
                  // Même ordre que le calcul : par date, les décès sans date à la fin.
                  const ordre = [...deces].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
                  const autre = d.personneId === 'pere' ? 'mere' : 'pere';
                  const conjointSurvivant = estParent && famille.maries && !ordre.slice(0, ordre.indexOf(d)).some((x) => x.personneId === autre);
                  return (
                    <div key={d.id} className="checklist-item" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
                      <span className="badge accent nodot" style={{ alignSelf: 'center' }}>{i + 1}</span>
                      <label style={{ flex: '1 1 150px' }}>Personne décédée
                        <select value={d.personneId} onChange={(e) => majDeces(d.id, { personneId: e.target.value })}>
                          {personnes.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
                        </select>
                      </label>
                      <label style={{ flex: '1 1 140px' }}>Date du décès<input type="date" value={d.date} onChange={(e) => majDeces(d.id, { date: e.target.value })} /></label>
                      <button className="ghost icone" aria-label="Retirer" onClick={() => setDeces((ds) => ds.filter((x) => x.id !== d.id))}><X size={15} /></button>
                      {estParent && !conjointSurvivant && (
                        <span className="hint" style={{ flex: '1 1 100%' }}>
                          {famille.maries ? "Second décès d'un parent : plus de conjoint survivant, ses droits reviennent aux enfants par parts égales." : "Parents non mariés : pas de droits pour le survivant, les enfants héritent par parts égales."}
                        </span>
                      )}
                      {conjointSurvivant && (
                        <label style={{ flex: '1 1 100%' }}>Choix du conjoint survivant
                          <select value={cleOption(d.optionConjoint)} onChange={(e) => majDeces(d.id, { optionConjoint: OPTIONS.find((o) => o.cle === e.target.value)!.valeur })}>
                            {OPTIONS.map((o) => <option key={o.cle} value={o.cle}>{o.label}</option>)}
                          </select>
                          <span className="hint">L'option légale « usufruit » n'existe que si tous les enfants sont communs. Le cantonnement suppose une donation entre époux (ou un testament).</span>
                        </label>
                      )}
                      {conjointSurvivant && d.optionConjoint.type === 'ddv' && d.optionConjoint.option === 'cantonnement' && (
                        <div style={{ flex: '1 1 100%' }}>
                          <ChampNombre
                            label="Part de la succession recueillie en usufruit"
                            value={d.optionConjoint.cantonnementPct ?? 25}
                            onChange={(v) => majDeces(d.id, { optionConjoint: { type: 'ddv', option: 'cantonnement', cantonnementPct: Math.min(100, v) } })}
                            suffixe="%"
                            hint="25 % = 1/4 en usufruit ; les enfants reçoivent la nue-propriété de cette part et la pleine propriété du reste"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="stack">
          {!partFamille.moins(Fraction.un).nul && (
            <div className="callout"><Info size={16} /><span>La famille détient {partFamille.toString()} du bien ; le reste appartient à des tiers et n'est pas suivi ici.</span></div>
          )}
          {etapes.map((e, i) => {
            const usufruitier = e.detentions.find((d) => !d.us.nul);
            const naissance = usufruitier ? personnes.find((p) => p.id === usufruitier.id && 'naissance' in p) as { naissance: string } | undefined : undefined;
            const ageU = naissance ? age(naissance.naissance, e.date || new Date().toISOString().slice(0, 10)) : undefined;
            const vals = valoriserDetentions(e.detentions, valeur, ageU);
            const derniere = i === etapes.length - 1;
            return (
              <div className="card" key={i} style={derniere ? { borderColor: 'var(--primary)' } : undefined}>
                <CardHead
                  icon={PieChart}
                  ton={derniere ? 'accent' : 'gold'}
                  titre={e.titre}
                  sousTitre={e.date ? `le ${new Date(e.date).toLocaleDateString('fr-FR')}` : i === 0 ? 'Avant tout décès' : 'Date à préciser'}
                  actions={derniere && i > 0 ? <span className="badge accent nodot">Situation actuelle</span> : undefined}
                />
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Personne</th><th>Droits sur le bien</th><th className="num">Valeur</th></tr></thead>
                    <tbody>
                      {vals.map((d) => (
                        <tr key={d.id}>
                          <td style={{ fontWeight: 600 }}>{d.nom}</td>
                          <td>
                            <div className="row" style={{ gap: 4 }}>
                              {!d.pp.nul && <span className="badge accent nodot">{d.pp.toString()} en pleine propriété</span>}
                              {!d.us.nul && <span className="badge gold nodot">{d.us.toString()} en usufruit</span>}
                              {!d.np.nul && <span className="badge nodot">{d.np.toString()} en nue-propriété</span>}
                            </div>
                          </td>
                          <td className="num">{d.valeur !== undefined ? euros(d.valeur) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!e.nonAttribue.nul && <div className="callout warn" style={{ marginTop: 10 }}><TriangleAlert size={15} /><span>{e.nonAttribue.toString()} du bien reste non attribué : dévolution à vérifier.</span></div>}
                {usufruitier && ageU !== undefined && <p className="note" style={{ marginBottom: 0 }}>Usufruit évalué selon l'âge de {usufruitier.nom} ({ageU} ans) à cette date (art. 669 CGI).</p>}
                {(e.explications.length > 0 || e.avertissements.length > 0) && (
                  <details style={{ marginTop: 10 }}>
                    <summary><ChevronRight size={16} />Explications</summary>
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: 'var(--muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
                      {e.explications.map((x, k) => <li key={k}>{x}</li>)}
                    </ul>
                    {e.avertissements.map((a, k) => <div key={k} className="callout warn" style={{ marginTop: 8, fontSize: '0.82rem' }}><TriangleAlert size={14} /><span>{a}</span></div>)}
                  </details>
                )}
              </div>
            );
          })}
          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              Hypothèses : enfants communs aux deux parents ; un enfant qui décède n'a ni conjoint ni descendant. Non gérés : testaments, renonciations,
              rapport des donations, usufruit successif. Les quotes-parts s'expriment en fractions exactes du bien entier.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
