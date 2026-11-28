import { useMemo, useState } from 'react';
import { BadgeCheck, Building2, ChevronRight, Gift, Hourglass, LandPlot, Printer, Scroll, ShoppingCart, SlidersHorizontal, Wallet } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { calculerPlusValue, PARAMS_PV_DEFAUT, PLAFOND_NON_RESIDENT, TAUX_IR, type ModeAcquisition, type ParamsPlusValue, type TypeBienPV } from '../lib/plusValue';
import { fr } from '../lib/delais';

export default function PlusValue() {
  const [p, setP] = useState<ParamsPlusValue>(PARAMS_PV_DEFAUT);
  const set = <K extends keyof ParamsPlusValue>(k: K, v: ParamsPlusValue[K]) => setP((x) => ({ ...x, [k]: v }));
  const r = useMemo(() => calculerPlusValue(p), [p]);

  // Simulation : même vente au prochain anniversaire d'acquisition
  const prochain = useMemo(() => {
    if (r.exoneration || r.annees < 5 || r.annees >= 30 || !p.dateAcquisition) return null;
    const date = `${Number(p.dateAcquisition.slice(0, 4)) + r.annees + 1}${p.dateAcquisition.slice(4)}`;
    const r2 = calculerPlusValue({ ...p, dateCession: date });
    const gain = r.total - r2.total;
    return gain > 1 ? { date, gain, total: r2.total } : null;
  }, [p, r]);

  const parts = [
    { nom: `Impôt sur le revenu (${TAUX_IR} %)`, valeur: r.impotRevenu, couleur: 'var(--series-1)' },
    { nom: `Prélèvements sociaux (${pct(r.tauxPS)})`, valeur: r.prelevementsSociaux, couleur: 'var(--series-2)' },
    { nom: 'Surtaxe (plus-value > 50 000 €)', valeur: r.surtaxe, couleur: 'var(--series-3)' },
  ];
  const part = (v: number) => (r.total ? (v / r.total) * 100 : 0);
  const anneesIR = Math.max(0, 22 - r.annees);
  const anneesPS = Math.max(0, 30 - r.annees);

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Plus-value immobilière"
        description="Impôt dû par le vendeur sur le gain réalisé lors de la vente d'un bien qui n'est pas sa résidence principale."
        actions={<button onClick={() => window.print()} className="no-print"><Printer size={16} />Imprimer</button>}
      />

      <div className="split">
        <div className="card no-print">
          <CardHead icon={SlidersHorizontal} titre="Paramètres" />
          <div className="form">
            <div className="form-section">Le vendeur</div>
            <label className="check full">
              <input type="checkbox" checked={p.residencePrincipale} onChange={(e) => set('residencePrincipale', e.target.checked)} />
              <span>Le bien est la résidence principale du vendeur au jour de la vente <span className="hint">(exonération totale)</span></span>
            </label>
            <ChampNombre label="Quote-part du vendeur" value={p.quotePart} onChange={(v) => set('quotePart', Math.min(100, v))} suffixe="%" hint="ex : 50 % pour un couple, calcul par vendeur" />
            <label className="check full">
              <input type="checkbox" checked={!!p.retraiteModeste} onChange={(e) => set('retraiteModeste', e.target.checked)} />
              <span>Retraité ou invalide aux revenus modestes <span className="hint">(revenu fiscal de référence de l'avant-dernière année sous le plafond de l'art. 1417 I du CGI, non soumis à l'IFI : exonération totale)</span></span>
            </label>
            <label className="check full">
              <input type="checkbox" checked={p.remploiPremierLogement !== undefined && p.remploiPremierLogement > 0} onChange={(e) => set('remploiPremierLogement', e.target.checked ? p.prixCession : 0)} />
              <span>Première cession d'un logement avec remploi <span className="hint">(pas propriétaire de sa résidence principale depuis 4 ans, rachat ou construction de sa résidence principale dans les 24 mois)</span></span>
            </label>
            {!!p.remploiPremierLogement && (
              <ChampNombre className="full" label="Part du prix réinvestie" value={p.remploiPremierLogement} onChange={(v) => set('remploiPremierLogement', Math.min(v, p.prixCession))} suffixe="€" step={1000} hint="Seule la fraction de plus-value correspondante est exonérée" />
            )}
            <label className="check full">
              <input type="checkbox" checked={!!p.nonResidentEEE} onChange={(e) => set('nonResidentEEE', e.target.checked)} />
              <span>Non-résident, ressortissant de l'Union européenne ou de l'EEE <span className="hint">(domicilié fiscalement en France au moins 2 ans, vente dans les 10 ans du départ : exonération jusqu'à {euros(PLAFOND_NON_RESIDENT)} de plus-value nette)</span></span>
            </label>
            <label className="check full">
              <input type="checkbox" checked={!!p.affilieSecuEEE} onChange={(e) => set('affilieSecuEEE', e.target.checked)} />
              <span>Affilié à la sécurité sociale d'un autre État de l'EEE ou de la Suisse <span className="hint">(prélèvement de solidarité de 7,5 % au lieu de 17,2 %)</span></span>
            </label>

            <div className="form-section">L'acquisition</div>
            <label className="full">
              Nature du bien
              <Segmented<TypeBienPV>
                value={p.typeBien ?? 'bati'}
                onChange={(v) => set('typeBien', v)}
                options={[
                  { value: 'bati', label: 'Bien bâti', icon: Building2 },
                  { value: 'terrain', label: 'Terrain à bâtir', icon: LandPlot },
                ]}
              />
            </label>
            <label className="full">
              Le vendeur a reçu le bien par
              <Segmented<ModeAcquisition>
                value={p.modeAcquisition}
                onChange={(v) => set('modeAcquisition', v)}
                options={[
                  { value: 'achat', label: 'Achat', icon: ShoppingCart },
                  { value: 'succession', label: 'Succession', icon: Scroll },
                  { value: 'donation', label: 'Donation', icon: Gift },
                ]}
              />
            </label>
            <label>Date d'acquisition<input type="date" value={p.dateAcquisition} onChange={(e) => set('dateAcquisition', e.target.value)} /></label>
            <ChampNombre
              label={p.modeAcquisition === 'achat' ? "Prix d'achat" : 'Valeur déclarée'}
              value={p.prixAcquisition}
              onChange={(v) => set('prixAcquisition', v)}
              suffixe="€"
              step={1000}
              hint={p.modeAcquisition === 'achat' ? undefined : `Valeur retenue dans la déclaration de ${p.modeAcquisition}`}
            />
            <ChampNombre
              label={p.modeAcquisition === 'achat' ? "Frais d'acquisition réels" : 'Frais et droits payés'}
              value={p.fraisAcquisitionReels}
              onChange={(v) => set('fraisAcquisitionReels', v)}
              suffixe="€"
              step={100}
              hint={p.modeAcquisition === 'achat' ? 'Sur justificatifs' : 'Droits de mutation, frais de notaire'}
            />
            {p.modeAcquisition === 'achat' && (
              <label className="check">
                <input type="checkbox" checked={p.forfaitFrais} onChange={(e) => set('forfaitFrais', e.target.checked)} />
                <span>Forfait de 7,5 % s'il est plus favorable</span>
              </label>
            )}
            <ChampNombre label="Travaux réels" value={p.travauxReels} onChange={(v) => set('travauxReels', v)} suffixe="€" step={1000} hint="Construction, agrandissement, rénovation, sur factures" />
            <label className="check">
              <input type="checkbox" checked={p.forfaitTravaux} onChange={(e) => set('forfaitTravaux', e.target.checked)} />
              <span>Forfait de 15 % s'il est plus favorable <span className="hint">(détention de plus de 5 ans)</span></span>
            </label>
            <ChampNombre label="Amortissements déduits (LMNP)" value={p.amortissementsLMNP} onChange={(v) => set('amortissementsLMNP', v)} suffixe="€" step={1000} hint="Réintégrés pour les ventes depuis le 15 février 2025, sauf exceptions" />

            <div className="form-section">La vente</div>
            <label>Date de la vente<input type="date" value={p.dateCession} onChange={(e) => set('dateCession', e.target.value)} /></label>
            <ChampNombre label="Prix de vente" value={p.prixCession} onChange={(v) => set('prixCession', v)} suffixe="€" step={1000} />
            <ChampNombre label="Frais de vente" value={p.fraisCession} onChange={(v) => set('fraisCession', v)} suffixe="€" step={100} hint="Diagnostics, commission d'agence payée par le vendeur…" />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            {r.exoneration ? (
              <>
                <div className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <div className="chip-icon ok"><BadgeCheck size={18} /></div>
                  <div>
                    <div className="hero-label">Aucun impôt de plus-value</div>
                    <div style={{ fontWeight: 600, marginTop: 4 }}>{r.exoneration}</div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div className="hero-label">Impôt total sur la plus-value</div>
                    <div className="hero">{euros(r.total)}</div>
                  </div>
                  <div className="spacer" />
                  <span className="badge accent nodot">{r.annees} an{r.annees > 1 ? 's' : ''} de détention</span>
                </div>
                <div className="row" style={{ gap: 6, color: 'var(--muted)', fontSize: '0.88rem' }}>
                  <Wallet size={15} /> Le vendeur conserve : <strong style={{ color: 'var(--ink)' }}>{euros(r.netVendeur)}</strong>
                  {p.quotePart < 100 && <span>(sur sa quote-part de {pct(p.quotePart)})</span>}
                </div>
                {r.total > 0 && (
                  <>
                    <div className="repartition" role="img" aria-label={parts.map((x) => `${x.nom} : ${euros(x.valeur)}`).join(', ')}>
                      {parts.filter((x) => x.valeur > 0).map((x) => (
                        <div key={x.nom} style={{ width: `${part(x.valeur)}%`, background: x.couleur }} title={`${x.nom} : ${euros(x.valeur)}`} />
                      ))}
                    </div>
                    <div className="legende">
                      {parts.map((x) => (
                        <div className="legende-item" key={x.nom}>
                          <span className="pastille" style={{ background: x.couleur }} />
                          <span className="nom">{x.nom}</span>
                          <span className="val">{euros(x.valeur)}</span>
                          <span className="part">{Math.round(part(x.valeur))} %</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
            {prochain && (
              <div className="callout info" style={{ marginTop: 16 }}>
                <Hourglass size={16} />
                <span>
                  En vendant à partir du <strong>{fr(prochain.date)}</strong>, l'impôt baisserait de <strong>{euros(prochain.gain)}</strong> ({euros(prochain.total)} au lieu de {euros(r.total)}).
                </span>
              </div>
            )}
            {!r.exoneration && r.annees < 30 && (
              <p className="note" style={{ marginBottom: 0 }}>
                Exonération d'impôt sur le revenu {anneesIR ? `dans ${anneesIR} an(s)` : 'acquise'} · exonération des prélèvements sociaux dans {anneesPS} an(s).
              </p>
            )}
          </div>

          <div className="card">
            <details open>
              <summary><ChevronRight size={16} />Détail du calcul</summary>
              <table className="detail-table" style={{ marginTop: 10 }}>
                <tbody>
                  <tr className="groupe"><td>Prix de vente net</td><td /><td className="num">{euros(r.prixCessionNet)}</td></tr>
                  <tr className="sub"><td>Prix de vente</td><td /><td className="num">{euros(p.prixCession)}</td></tr>
                  {p.fraisCession > 0 && <tr className="sub"><td>Frais de vente</td><td /><td className="num">− {euros(p.fraisCession)}</td></tr>}

                  <tr className="groupe"><td>Prix d'acquisition majoré</td><td /><td className="num">{euros(r.prixAcquisitionMajore)}</td></tr>
                  <tr className="sub"><td>{p.modeAcquisition === 'achat' ? "Prix d'achat" : 'Valeur déclarée'}</td><td /><td className="num">{euros(p.prixAcquisition)}</td></tr>
                  <tr className="sub"><td>Frais d'acquisition</td><td className="num taux">{r.fraisForfaitApplique ? 'forfait 7,5 %' : 'réels'}</td><td className="num">+ {euros(r.fraisAcquisitionRetenus)}</td></tr>
                  <tr className="sub"><td>Travaux</td><td className="num taux">{r.travauxForfaitApplique ? 'forfait 15 %' : 'réels'}</td><td className="num">+ {euros(r.travauxRetenus)}</td></tr>
                  {p.amortissementsLMNP > 0 && <tr className="sub"><td>Amortissements LMNP réintégrés</td><td /><td className="num">− {euros(p.amortissementsLMNP)}</td></tr>}

                  <tr className="groupe"><td>Plus-value brute</td><td className="num taux">{p.quotePart < 100 ? `quote-part ${pct(p.quotePart)}` : ''}</td><td className="num">{euros(r.plusValueBruteQuotePart)}</td></tr>
                  {r.fractionRemploi > 0 && r.fractionRemploi < 1 && <tr className="sub"><td>Exonération pour remploi</td><td className="num taux">{pct(Math.round(r.fractionRemploi * 10000) / 100)}</td><td className="num">appliquée</td></tr>}

                  <tr className="groupe"><td>Impôt sur le revenu</td><td /><td className="num">{euros(r.impotRevenu)}</td></tr>
                  <tr className="sub"><td>Abattement pour {r.annees} ans de détention</td><td className="num taux">{pct(r.abattementIR)}</td><td className="num">base {euros(r.baseIR)}</td></tr>
                  {r.exonerationNonResident > 0 && <tr className="sub"><td>Exonération non-résident</td><td /><td className="num">− {euros(r.exonerationNonResident)}</td></tr>}
                  <tr className="sub"><td>Taux</td><td className="num taux">{TAUX_IR} %</td><td className="num">{euros(r.impotRevenu)}</td></tr>

                  <tr className="groupe"><td>Prélèvements sociaux</td><td /><td className="num">{euros(r.prelevementsSociaux)}</td></tr>
                  <tr className="sub"><td>Abattement pour {r.annees} ans de détention</td><td className="num taux">{pct(r.abattementPS)}</td><td className="num">base {euros(r.basePS)}</td></tr>
                  <tr className="sub"><td>Taux</td><td className="num taux">{pct(r.tauxPS)}</td><td className="num">{euros(r.prelevementsSociaux)}</td></tr>

                  {r.surtaxe > 0 && <tr className="groupe"><td>Surtaxe sur plus-value élevée</td><td className="num taux">base {euros(r.baseIR)}</td><td className="num">{euros(r.surtaxe)}</td></tr>}
                  <tr className="total"><td>Total</td><td /><td className="num">{euros(r.total)}</td></tr>
                </tbody>
              </table>
            </details>
          </div>

          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <span>
              Non pris en compte : cessions à un organisme de logement social, expropriation, droit de surélévation, répartition des frais en cas de
              vente d'une partie du bien. Non-résident : la même proportion d'exonération est appliquée aux prélèvements sociaux (approximation).
              Le seuil de 15 000 € est appliqué à la quote-part du vendeur : à vérifier selon la situation (indivision, communauté).
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
