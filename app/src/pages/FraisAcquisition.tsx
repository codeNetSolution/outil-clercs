import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, ChevronRight, Home, Printer, SlidersHorizontal, Wallet } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { calculerFraisAcquisition, PARAMS_DEFAUT, type ParamsAcquisition, type TypeBien } from '../lib/fraisAcquisition';
import { DEPARTEMENTS, SOURCE_DMTO, trouverDepartement } from '../lib/departements';

export default function FraisAcquisition() {
  const [params] = useSearchParams();
  const [p, setP] = useState<ParamsAcquisition>(() => {
    const prix = parseFloat(params.get('prix') ?? '');
    const d = trouverDepartement(params.get('dep') ?? '');
    return {
      ...PARAMS_DEFAUT,
      ...(prix > 0 ? { prix } : {}),
      ...(d ? { departement: d.code, tauxDepartemental: d.taux, tauxPrimoAccedant: d.tauxPrimo } : {}),
    };
  });
  const set = <K extends keyof ParamsAcquisition>(k: K, v: ParamsAcquisition[K]) => setP((x) => ({ ...x, [k]: v }));
  const r = useMemo(() => calculerFraisAcquisition(p), [p]);
  const dep = trouverDepartement(p.departement);
  const choisirDepartement = (code: string) => {
    const d = trouverDepartement(code);
    setP((x) => (d ? { ...x, departement: code, tauxDepartemental: d.taux, tauxPrimoAccedant: d.tauxPrimo } : { ...x, departement: '', tauxPrimoAccedant: undefined }));
  };

  const droitsEtTaxes = r.droits.total + r.csi;
  const parts = [
    { nom: "Droits et taxes (État, collectivités)", valeur: droitsEtTaxes, couleur: 'var(--series-1)' },
    { nom: 'Émoluments du notaire (TTC)', valeur: r.emolumentsTTC, couleur: 'var(--series-2)' },
    { nom: 'Débours', valeur: r.debours, couleur: 'var(--series-3)' },
  ];
  const partPct = (v: number) => (r.total ? (v / r.total) * 100 : 0);

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Frais d'acquisition"
        description="Estimation des « frais de notaire » d'une vente immobilière, détaillée poste par poste."
        actions={<button onClick={() => window.print()} className="no-print"><Printer size={16} />Imprimer</button>}
      />

      <div className="split">
        <div className="card no-print">
          <CardHead icon={SlidersHorizontal} titre="Paramètres de la vente" />
          <div className="form">
            <div className="form-section">Le bien</div>
            <label className="full">
              Type de bien
              <Segmented<TypeBien>
                value={p.typeBien}
                onChange={(v) => set('typeBien', v)}
                options={[
                  { value: 'ancien', label: 'Ancien', icon: Home },
                  { value: 'neuf', label: 'Neuf (VEFA)', icon: Building2 },
                ]}
              />
            </label>
            <ChampNombre label="Prix de vente" value={p.prix} onChange={(v) => set('prix', v)} suffixe="€" step={1000} />
            <ChampNombre label="Dont mobilier" value={p.mobilier} onChange={(v) => set('mobilier', v)} suffixe="€" step={500} hint="Déduit de l'assiette des droits" />
            {p.typeBien === 'ancien' && (
              <>
                <label className="full">
                  Département du bien
                  <select value={p.departement} onChange={(e) => choisirDepartement(e.target.value)}>
                    <option value="">Choisir un département… (ou saisir le taux)</option>
                    {DEPARTEMENTS.map((d) => (
                      <option key={d.code} value={d.code}>{d.code.replace('M', '')} · {d.nom} : {d.taux.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} %</option>
                    ))}
                  </select>
                  <span className="hint">
                    Taux officiels au {SOURCE_DMTO.applicableAu} (<a href={SOURCE_DMTO.url} target="_blank" rel="noreferrer">source DGFiP</a>). Vérifiez qu'aucune nouvelle délibération n'est intervenue depuis.
                  </span>
                </label>
                {!dep && (
                  <ChampNombre label="Taux départemental (saisie manuelle)" value={p.tauxDepartemental} onChange={(v) => set('tauxDepartemental', Math.min(5, v))} suffixe="%" step={0.1} />
                )}
                {dep?.note && <div className="callout warn full" style={{ fontSize: '0.82rem' }}><span>{dep.note}</span></div>}
                <label className="check full">
                  <input type="checkbox" checked={p.primoAccedant} onChange={(e) => set('primoAccedant', e.target.checked)} />
                  <span>Primo-accédant achetant sa résidence principale<br /><span className="hint">{dep ? `Taux applicable : ${dep.tauxPrimo.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} %` : 'Pas de relèvement au-delà de 4,50 %'}</span></span>
                </label>
              </>
            )}

            <div className="form-section">Frais de l'étude</div>
            <ChampNombre label="Émoluments de formalités HT" value={p.emolumentsFormalitesHT} onChange={(v) => set('emolumentsFormalitesHT', v)} suffixe="€" step={50} hint="Forfait indicatif" />
            <ChampNombre label="Débours" value={p.debours} onChange={(v) => set('debours', v)} suffixe="€" step={50} hint="Cadastre, état hypothécaire…" />
            <ChampNombre label="Remise sur la tranche > 100 000 €" value={p.remisePct} onChange={(v) => set('remisePct', Math.min(20, v))} suffixe="%" hint="Facultative, 20 % maximum" />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="hero-label">Total estimé des frais</div>
                <div className="hero">{euros(r.total)}</div>
              </div>
              <div className="spacer" />
              <span className="badge accent nodot">{pct(r.pourcentagePrix)} du prix</span>
            </div>
            <div className="row" style={{ gap: 6, color: 'var(--muted)', fontSize: '0.88rem' }}>
              <Wallet size={15} /> Budget total de l'acquéreur : <strong style={{ color: 'var(--ink)' }}>{euros(p.prix + r.total)}</strong>
            </div>

            <div
              className="repartition"
              role="img"
              aria-label={parts.map((x) => `${x.nom} : ${euros(x.valeur)} (${Math.round(partPct(x.valeur))} %)`).join(', ')}
            >
              {parts.filter((x) => x.valeur > 0).map((x) => (
                <div key={x.nom} style={{ width: `${partPct(x.valeur)}%`, background: x.couleur }} title={`${x.nom} : ${euros(x.valeur)}`} />
              ))}
            </div>
            <div className="legende">
              {parts.map((x) => (
                <div className="legende-item" key={x.nom}>
                  <span className="pastille" style={{ background: x.couleur }} />
                  <span className="nom">{x.nom}</span>
                  <span className="val">{euros(x.valeur)}</span>
                  <span className="part">{Math.round(partPct(x.valeur))} %</span>
                </div>
              ))}
            </div>
            <div className="callout info" style={{ marginTop: 16 }}>
              <span>Seuls les émoluments ({Math.round(partPct(r.emolumentsTTC))} %) rémunèrent l'étude ; le reste est reversé à l'État, aux collectivités et aux tiers.</span>
            </div>
          </div>

          <div className="card">
            <details open>
              <summary><ChevronRight size={16} />Détail du calcul</summary>
              <table className="detail-table" style={{ marginTop: 10 }}>
                <tbody>
                  <tr className="groupe"><td>Droits et taxes</td><td /><td className="num">{euros(droitsEtTaxes)}</td></tr>
                  {p.typeBien === 'ancien' ? (
                    <>
                      <tr className="sub"><td>Taxe départementale</td><td className="num taux">{pct(r.droits.tauxDepartementalEffectif)}</td><td className="num">{euros(r.droits.departemental)}</td></tr>
                      <tr className="sub"><td>Taxe communale</td><td className="num taux">1,2 %</td><td className="num">{euros(r.droits.communal)}</td></tr>
                      <tr className="sub"><td>Frais d'assiette et de recouvrement</td><td className="num taux">2,37 % de la taxe dép.</td><td className="num">{euros(r.droits.fraisAssiette)}</td></tr>
                    </>
                  ) : (
                    <>
                      <tr className="sub"><td>Taxe de publicité foncière</td><td className="num taux">0,70 %</td><td className="num">{euros(r.droits.departemental)}</td></tr>
                      <tr className="sub"><td>Frais d'assiette</td><td className="num taux">2,14 %</td><td className="num">{euros(r.droits.fraisAssiette)}</td></tr>
                    </>
                  )}
                  <tr className="sub"><td>Contribution de sécurité immobilière</td><td className="num taux">0,10 %</td><td className="num">{euros(r.csi)}</td></tr>

                  <tr className="groupe"><td>Émoluments du notaire</td><td /><td className="num">{euros(r.emolumentsTTC)}</td></tr>
                  {r.emolumentsDetail.map((l) => (
                    <tr className="sub" key={l.de}>
                      <td>De {euros(l.de)} à {Number.isFinite(l.a) ? euros(l.a) : 'au-delà'}</td>
                      <td className="num taux">{pct(l.taux)}</td>
                      <td className="num">{euros(l.montant)}</td>
                    </tr>
                  ))}
                  {r.remise > 0 && <tr className="sub"><td>Remise</td><td className="num taux">{pct(p.remisePct)}</td><td className="num">− {euros(r.remise)}</td></tr>}
                  {r.plafondApplique && <tr className="sub"><td colSpan={3}><span className="badge warn">Plafond de 10 % de la valeur du bien appliqué</span></td></tr>}
                  {r.majorationDOM > 0 && <tr className="sub"><td>Majoration outre-mer (art. A444-53)</td><td className="num taux">{r.majorationDOM} %</td><td className="num">{euros(r.montantMajoration)}</td></tr>}
                  <tr className="sub"><td>Émoluments de formalités HT</td><td /><td className="num">{euros(r.emolumentsFormalitesHT)}</td></tr>
                  <tr className="sub"><td>TVA</td><td className="num taux">{r.tauxTVA.toLocaleString('fr-FR')} %</td><td className="num">{euros(r.tvaSurEmoluments)}</td></tr>

                  <tr className="groupe"><td>Débours</td><td /><td className="num">{euros(r.debours)}</td></tr>
                  <tr className="total"><td>Total</td><td /><td className="num">{euros(r.total)}</td></tr>
                </tbody>
              </table>
              <p className="note">Assiette des droits : {euros(r.assiette)} · taux global des droits : {pct(r.droits.tauxGlobal)}.</p>
            </details>
          </div>
        </div>
      </div>
    </>
  );
}
