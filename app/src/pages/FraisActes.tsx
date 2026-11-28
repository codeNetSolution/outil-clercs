import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, ChevronRight, Gift, Info, KeyRound, Printer, Scroll, SlidersHorizontal, Unlock } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { DEPARTEMENTS } from '../lib/departements';
import { fraisDonation, fraisMainlevee, fraisPret, fraisSuccession, majorationDOM, tauxTVA, type Garantie, type ResultatFrais } from '../lib/fraisActes';
import { calculerDroits, LIENS, type Lien } from '../lib/succession';

type Onglet = 'pret' | 'mainlevee' | 'donation' | 'succession';

export default function FraisActes() {
  const [params, setParams] = useSearchParams();
  const onglet = (params.get('acte') as Onglet) || 'pret';
  const setOnglet = (o: Onglet) => setParams({ acte: o }, { replace: true });
  const [departement, setDepartement] = useState('');

  // Prêt
  const [capital, setCapital] = useState(200000);
  const [garantie, setGarantie] = useState<Garantie>('preteurDeniers');
  const [accessoires, setAccessoires] = useState(20);
  // Mainlevée
  const [montantInscrit, setMontantInscrit] = useState(120000);
  // Donation
  const [valeurDon, setValeurDon] = useState(200000);
  const [argentSeulement, setArgentSeulement] = useState(false);
  const [immeublesDon, setImmeublesDon] = useState(200000);
  const [tauxTPF, setTauxTPF] = useState(0.6);
  const [nbDonataires, setNbDonataires] = useState(2);
  const [lienDon, setLienDon] = useState<Lien>('enfant');
  const [anterieures, setAnterieures] = useState(0);
  // Succession
  const [actifBrut, setActifBrut] = useState(400000);
  const [immeublesSucc, setImmeublesSucc] = useState(300000);
  const [notoriete, setNotoriete] = useState(true);
  // Commun
  const [formalites, setFormalites] = useState(150);
  const [debours, setDebours] = useState(100);

  const dep = departement || undefined;
  const r: ResultatFrais = useMemo(() => {
    switch (onglet) {
      case 'mainlevee':
        return fraisMainlevee({ montantInscrit, formalitesHT: formalites, debours, departement: dep });
      case 'donation':
        return fraisDonation({ valeur: valeurDon, argentSeulement, valeurImmeubles: argentSeulement ? 0 : Math.min(immeublesDon, valeurDon), tauxTPF, formalitesHT: formalites, debours, departement: dep });
      case 'succession':
        return fraisSuccession({ actifBrut, valeurImmeubles: Math.min(immeublesSucc, actifBrut), notoriete, formalitesHT: formalites, debours, departement: dep });
      default:
        return fraisPret({ capital, garantie, accessoiresPct: accessoires, formalitesHT: formalites, debours, departement: dep });
    }
  }, [onglet, montantInscrit, formalites, debours, dep, valeurDon, argentSeulement, immeublesDon, tauxTPF, actifBrut, immeublesSucc, notoriete, capital, garantie, accessoires]);

  const droitsDonation = useMemo(() => {
    if (onglet !== 'donation' || nbDonataires < 1) return null;
    const part = valeurDon / nbDonataires;
    const d = calculerDroits({ operation: 'donation', lien: lienDon, montant: part, handicap: false, donationsAnterieures: anterieures, donFamilialArgent: false });
    return { part, parDonataire: d.droits, total: d.droits * nbDonataires };
  }, [onglet, nbDonataires, valeurDon, lienDon, anterieures]);

  const titres: Record<Onglet, string> = {
    pret: "Frais d'un acte de prêt",
    mainlevee: "Frais d'une mainlevée d'hypothèque",
    donation: "Frais d'une donation",
    succession: "Frais de règlement d'une succession",
  };
  const groupes: { cle: 'emoluments' | 'taxes' | 'debours'; titre: string }[] = [
    { cle: 'emoluments', titre: 'Émoluments du notaire' },
    { cle: 'taxes', titre: 'Taxes' },
    { cle: 'debours', titre: 'Débours' },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Frais d'actes"
        description="Émoluments réglementés et taxes des actes courants autres que la vente."
        actions={<button onClick={() => window.print()} className="no-print"><Printer size={16} />Imprimer</button>}
      />

      <div className="tabs no-print" role="tablist">
        {([
          ['pret', 'Prêt', Banknote],
          ['mainlevee', 'Mainlevée', Unlock],
          ['donation', 'Donation', Gift],
          ['succession', 'Succession', Scroll],
        ] as const).map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={onglet === id} className={onglet === id ? 'active' : ''} onClick={() => setOnglet(id)}>
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      <div className="split">
        <div className="card no-print">
          <CardHead icon={SlidersHorizontal} titre="Paramètres" />
          <div className="form">
            {onglet === 'pret' && (
              <>
                <ChampNombre label="Capital emprunté" value={capital} onChange={setCapital} suffixe="€" step={1000} />
                <ChampNombre label="Accessoires garantis" value={accessoires} onChange={setAccessoires} suffixe="%" hint="Intérêts et frais garantis en plus du capital, souvent 20 %" />
                <label className="full">
                  Garantie
                  <Segmented<Garantie>
                    value={garantie}
                    onChange={setGarantie}
                    options={[
                      { value: 'preteurDeniers', label: 'Prêteur de deniers', icon: KeyRound },
                      { value: 'hypotheque', label: 'Hypothèque', icon: Banknote },
                    ]}
                  />
                  <span className="hint">
                    {garantie === 'preteurDeniers'
                      ? "Hypothèque légale spéciale du prêteur de deniers (ex-privilège) : exonérée de taxe de publicité foncière, pour le financement d'un bien existant."
                      : 'Hypothèque conventionnelle : taxe de publicité foncière de 0,715 % sur le montant garanti (construction, travaux, VEFA…).'}
                  </span>
                </label>
              </>
            )}
            {onglet === 'mainlevee' && (
              <ChampNombre className="full" label="Montant de l'inscription à radier" value={montantInscrit} onChange={setMontantInscrit} suffixe="€" step={1000} hint="Capital et accessoires inscrits. La mainlevée est inutile un an après la dernière échéance du prêt (radiation automatique)." />
            )}
            {onglet === 'donation' && (
              <>
                <ChampNombre label="Valeur donnée (pleine propriété)" value={valeurDon} onChange={setValeurDon} suffixe="€" step={1000} hint="Même en cas de réserve d'usufruit" />
                <label className="check full">
                  <input type="checkbox" checked={argentSeulement} onChange={(e) => setArgentSeulement(e.target.checked)} />
                  <span>Donation uniquement de sommes d'argent, créances ou titres cotés <span className="hint">(barème réduit)</span></span>
                </label>
                {!argentSeulement && (
                  <>
                    <ChampNombre label="Dont immeubles" value={immeublesDon} onChange={setImmeublesDon} suffixe="€" step={1000} />
                    <ChampNombre label="Taxe de publicité foncière" value={tauxTPF} onChange={setTauxTPF} suffixe="%" step={0.01} hint="Taux à vérifier (0,60 % selon plusieurs sources)" />
                  </>
                )}
                <div className="form-section">Droits de donation</div>
                <ChampNombre label="Nombre de donataires" value={nbDonataires} onChange={(v) => setNbDonataires(Math.max(1, Math.floor(v)))} suffixe="pers." hint="Parts égales" />
                <label>Lien avec le donateur
                  <select value={lienDon} onChange={(e) => setLienDon(e.target.value as Lien)}>
                    {LIENS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </label>
                <ChampNombre label="Donations antérieures < 15 ans, par donataire" value={anterieures} onChange={setAnterieures} suffixe="€" step={1000} />
              </>
            )}
            {onglet === 'succession' && (
              <>
                <ChampNombre label="Actif brut de succession" value={actifBrut} onChange={setActifBrut} suffixe="€" step={1000} hint="Y compris la part de communauté" />
                <ChampNombre label="Dont immeubles" value={immeublesSucc} onChange={setImmeublesSucc} suffixe="€" step={1000} hint="Pour l'attestation immobilière" />
                <label className="check full">
                  <input type="checkbox" checked={notoriete} onChange={(e) => setNotoriete(e.target.checked)} />
                  <span>Acte de notoriété</span>
                </label>
              </>
            )}

            <div className="form-section">Commun</div>
            <label className="full">
              Département
              <select value={departement} onChange={(e) => setDepartement(e.target.value)}>
                <option value="">France métropolitaine</option>
                {DEPARTEMENTS.filter((d) => d.code.length === 3 && !d.code.endsWith('M')).map((d) => (
                  <option key={d.code} value={d.code}>{d.nom} : émoluments +{majorationDOM(d.code)} %, TVA {tauxTVA(d.code).toLocaleString('fr-FR')} %</option>
                ))}
              </select>
            </label>
            <ChampNombre label="Émoluments de formalités HT" value={formalites} onChange={setFormalites} suffixe="€" step={10} hint="Forfait indicatif" />
            <ChampNombre label="Débours" value={debours} onChange={setDebours} suffixe="€" step={10} hint="Forfait indicatif" />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <div className="hero-label">{titres[onglet]}</div>
            <div className="hero">{euros(r.total)}</div>
            <div className="row" style={{ gap: 16, color: 'var(--muted)', fontSize: '0.86rem' }}>
              <span>Émoluments TTC : <strong style={{ color: 'var(--ink)' }}>{euros(r.emolumentsHT + r.tva)}</strong></span>
              <span>Taxes : <strong style={{ color: 'var(--ink)' }}>{euros(r.taxes)}</strong></span>
            </div>
            {droitsDonation && (
              <div className="callout info" style={{ marginTop: 14 }}>
                <Gift size={16} />
                <span>
                  Droits de donation : <strong>{euros(droitsDonation.total)}</strong> ({euros(droitsDonation.parDonataire)} par donataire, pour une part de {euros(droitsDonation.part)}).
                  Coût total de la donation : <strong>{euros(r.total + droitsDonation.total)}</strong>.
                </span>
              </div>
            )}
          </div>

          <div className="card">
            <details open>
              <summary><ChevronRight size={16} />Détail du calcul</summary>
              <table className="detail-table" style={{ marginTop: 10 }}>
                <tbody>
                  {groupes.map((g) => {
                    const lignes = r.lignes.filter((l) => l.groupe === g.cle);
                    if (!lignes.length) return null;
                    const sousTotal = lignes.reduce((s, l) => s + l.montant, 0);
                    return (
                      <FragmentGroupe key={g.cle} titre={g.titre} sousTotal={sousTotal}>
                        {lignes.map((l, i) => (
                          <tr className="sub" key={i}><td>{l.libelle}</td><td className="num taux">{l.detail}</td><td className="num">{euros(l.montant)}</td></tr>
                        ))}
                      </FragmentGroupe>
                    );
                  })}
                  <tr className="total"><td>Total</td><td /><td className="num">{euros(r.total)}</td></tr>
                </tbody>
              </table>
              {r.bareme && (
                <p className="note">
                  Barème appliqué : {r.bareme.map((l) => `${euros(l.base)} à ${pct(l.taux)}`).join(' · ')}.
                </p>
              )}
            </details>
          </div>

          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              Émoluments : art. A444-53 et suivants du Code de commerce (tarifs prolongés jusqu'au 29 février 2028). Les émoluments de formalités et
              les débours varient selon le dossier : ajustez-les. La remise facultative de l'art. A444-174 n'est pas appliquée ici.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

function FragmentGroupe(props: { titre: string; sousTotal: number; children: React.ReactNode }) {
  return (
    <>
      <tr className="groupe"><td>{props.titre}</td><td /><td className="num">{euros(props.sousTotal)}</td></tr>
      {props.children}
    </>
  );
}
