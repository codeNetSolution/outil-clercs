import { useMemo, useState } from 'react';
import { ArrowRightLeft, Building, Check, Copy, Info, Landmark, Plus, ScrollText, X } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros } from '../lib/bareme';
import { nombreEnLettres } from '../lib/modeles';
import { anneeCivile, prorata, trimestreCivil, type LigneProrata } from '../lib/prorata';
import { uid } from '../lib/store';

type Charge = 'acquereur' | 'vendeur';

const montantLettres = (n: number) => {
  const e = Math.floor(n);
  const c = Math.round((n - e) * 100);
  return `${nombreEnLettres(e)} euro${e > 1 ? 's' : ''}${c ? ` et ${nombreEnLettres(c)} centime${c > 1 ? 's' : ''}` : ''}`;
};

export default function Prorata() {
  const [dateVente, setDateVente] = useState(new Date().toISOString().slice(0, 10));
  const [jourSignature, setJourSignature] = useState<Charge>('acquereur');
  const [taxeFonciere, setTaxeFonciere] = useState(1200);
  const [autres, setAutres] = useState<LigneProrata[]>([]);
  const [copie, setCopie] = useState(false);

  const periodeTF = anneeCivile(dateVente || '2026-01-01');
  const acqJour = jourSignature === 'acquereur';
  const rTF = useMemo(() => (dateVente ? prorata({ montant: taxeFonciere, ...periodeTF }, dateVente, acqJour) : null), [dateVente, taxeFonciere, acqJour, periodeTF.debut]); // eslint-disable-line react-hooks/exhaustive-deps
  const rAutres = autres.map((l) => ({ l, r: dateVente && l.debut && l.fin && l.fin >= l.debut ? prorata(l, dateVente, acqJour) : null }));
  const total = (rTF?.partAcquereur ?? 0) + rAutres.reduce((s, x) => s + (x.r?.partAcquereur ?? 0), 0);

  const majAutre = (id: string, c: Partial<LigneProrata>) => setAutres((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)));
  const ajouterCopro = () => setAutres((ls) => [...ls, { id: uid(), libelle: 'Charges de copropriété du trimestre', montant: 600, ...trimestreCivil(dateVente || '2026-01-01') }]);
  const ajouterAutre = () => setAutres((ls) => [...ls, { id: uid(), libelle: 'Autre charge', montant: 0, debut: periodeTF.debut, fin: periodeTF.fin }]);

  const clause = rTF
    ? `TAXE FONCIÈRE\n\nLe vendeur déclare que la taxe foncière de l'année ${dateVente.slice(0, 4)} s'élève à la somme de ${euros(taxeFonciere)}. ` +
      `L'acquéreur remboursera au vendeur la fraction de cette taxe correspondant à la période courant du ${fr(acqJour ? dateVente : ajouterUnJour(dateVente))} au 31 décembre ${dateVente.slice(0, 4)}, ` +
      `soit ${rTF.joursAcquereur} jours sur ${rTF.joursPeriode}, représentant la somme de ${montantLettres(rTF.partAcquereur)} (${euros(rTF.partAcquereur)}), ` +
      `payable le jour de la signature de l'acte.` +
      rAutres.filter((x) => x.r && x.r.partAcquereur > 0).map((x) => `\n\n${x.l.libelle.toUpperCase()}\n\nPour la période du ${fr(x.l.debut)} au ${fr(x.l.fin)}, d'un montant de ${euros(x.l.montant)}, l'acquéreur remboursera au vendeur la somme de ${euros(x.r!.partAcquereur)}, correspondant à ${x.r!.joursAcquereur} jours sur ${x.r!.joursPeriode}.`).join('')
    : '';

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(clause);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      alert('Copie impossible dans ce navigateur.');
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Prorata de taxe foncière"
        description="Somme que l'acquéreur rembourse au vendeur pour la taxe foncière de l'année (et, si besoin, pour d'autres charges), au jour près."
      />

      <div className="split">
        <div className="stack">
          <div className="card">
            <CardHead icon={Landmark} ton="gold" titre="Taxe foncière" />
            <div className="form">
              <label>Date de la vente<input type="date" value={dateVente} onChange={(e) => setDateVente(e.target.value)} /></label>
              <ChampNombre label={`Taxe foncière ${dateVente.slice(0, 4) || ''}`} value={taxeFonciere} onChange={setTaxeFonciere} suffixe="€" step={10} hint="Montant total de l'avis. Si l'avis de l'année n'est pas encore reçu : montant de l'an dernier" />
              <label className="full">
                Le jour de la signature est à la charge de
                <Segmented<Charge>
                  value={jourSignature}
                  onChange={setJourSignature}
                  options={[
                    { value: 'acquereur', label: "L'acquéreur" },
                    { value: 'vendeur', label: 'Le vendeur' },
                  ]}
                />
                <span className="hint">Selon l'usage de l'étude et la rédaction de l'acte</span>
              </label>
            </div>
          </div>

          <div className="card">
            <CardHead icon={Building} titre="Autres charges à répartir" sousTitre="Facultatif" />
            {autres.length > 0 && (
              <div className="checklist" style={{ marginBottom: 12 }}>
                {rAutres.map(({ l, r }) => (
                  <div key={l.id} className="checklist-item" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <label style={{ flex: '1 1 100%' }}>Libellé<input value={l.libelle} onChange={(e) => majAutre(l.id, { libelle: e.target.value })} /></label>
                    <div style={{ flex: '1 1 120px' }}><ChampNombre label="Montant" value={l.montant} onChange={(v) => majAutre(l.id, { montant: v })} suffixe="€" step={10} /></div>
                    <label style={{ flex: '1 1 140px' }}>Du<input type="date" value={l.debut} onChange={(e) => majAutre(l.id, { debut: e.target.value })} /></label>
                    <label style={{ flex: '1 1 140px' }}>Au<input type="date" value={l.fin} onChange={(e) => majAutre(l.id, { fin: e.target.value })} /></label>
                    <button className="ghost icone" onClick={() => setAutres((ls) => ls.filter((x) => x.id !== l.id))} aria-label="Retirer"><X size={15} /></button>
                    {!r && <span className="hint" style={{ flex: '1 1 100%', color: 'var(--warn)' }}>Vérifiez les dates de la période.</span>}
                  </div>
                ))}
              </div>
            )}
            <div className="row">
              <button className="petit" onClick={ajouterCopro}><Plus size={15} />Charges de copropriété du trimestre</button>
              <button className="petit" onClick={ajouterAutre}><Plus size={15} />Autre charge</button>
            </div>
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <div className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <div className="chip-icon"><ArrowRightLeft size={18} /></div>
              <div>
                <div className="hero-label">L'acquéreur rembourse au vendeur</div>
                <div className="hero">{euros(total)}</div>
              </div>
            </div>
            {rTF && (
              <table className="detail-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr className="groupe"><td>Taxe foncière {dateVente.slice(0, 4)}</td><td className="num taux">{rTF.joursAcquereur} j / {rTF.joursPeriode}</td><td className="num">{euros(rTF.partAcquereur)}</td></tr>
                  <tr className="sub"><td>Part du vendeur</td><td className="num taux">{rTF.joursVendeur} jours</td><td className="num">{euros(rTF.partVendeur)}</td></tr>
                  <tr className="sub"><td>Part de l'acquéreur</td><td className="num taux">{rTF.joursAcquereur} jours</td><td className="num">{euros(rTF.partAcquereur)}</td></tr>
                  {rAutres.map(({ l, r }) => r && (
                    <tr className="groupe" key={l.id}><td>{l.libelle}</td><td className="num taux">{r.joursAcquereur} j / {r.joursPeriode}</td><td className="num">{euros(r.partAcquereur)}</td></tr>
                  ))}
                  <tr className="total"><td>Total à rembourser</td><td /><td className="num">{euros(total)}</td></tr>
                </tbody>
              </table>
            )}
          </div>

          {clause && (
            <div className="card">
              <CardHead icon={ScrollText} titre="Paragraphe pour l'acte" actions={<button className="petit" onClick={copier}>{copie ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier</>}</button>} />
              <div className="papier" style={{ minHeight: 0, padding: '24px 26px', fontSize: '0.92rem', maxHeight: 'none' }}>{clause}</div>
              <p className="note" style={{ marginBottom: 0 }}>Trame indicative, à adapter à la rédaction de l'étude.</p>
            </div>
          )}

          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              La taxe foncière est due en totalité par le propriétaire au 1er janvier (art. 1415 CGI) ; la répartition entre vendeur et acquéreur est une convention entre les parties.
              La taxe d'enlèvement des ordures ménagères figurant sur l'avis suit généralement le même prorata.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

/** Date au style des actes : « 1er juillet 2026 ». */
function fr(iso: string) {
  const d = new Date(iso + 'T00:00:00Z');
  const j = d.getUTCDate();
  return `${j === 1 ? '1er' : j} ${d.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })} ${d.getUTCFullYear()}`;
}

function ajouterUnJour(iso: string) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
