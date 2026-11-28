import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Gift, Info, Landmark, Scale, Scroll, ShieldCheck, UserPlus, X } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, initiales, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { calculerAssuranceVie, calculerDroits, demembrement, LIENS, type Lien, type Operation } from '../lib/succession';
import { uid } from '../lib/store';

interface Beneficiaire {
  id: string;
  nom: string;
  lien: Lien;
  quotePart: number; // % de l'actif net (succession) ou montant (donation)
  handicap: boolean;
  donationsAnterieures: number;
  donFamilial: boolean;
  fractionAbattement?: number; // représentation (art. 779 I CGI)
  exonerationFratrie?: boolean; // art. 796-0 ter
  avAvant70?: number; // assurance-vie : capital reçu (primes versées avant 70 ans)
  avApres70?: number; // assurance-vie : primes versées après 70 ans
}

const nouveau = (n: number, quotePart: number): Beneficiaire => ({
  id: uid(),
  nom: `Bénéficiaire ${n}`,
  lien: 'enfant',
  quotePart,
  handicap: false,
  donationsAnterieures: 0,
  donFamilial: false,
});

export default function Succession() {
  const etat = useLocation().state as { actifBrut: number; passif: number; benefs: Partial<Beneficiaire>[] } | null;
  const [operation, setOperation] = useState<Operation>('succession');
  const [actifBrut, setActifBrut] = useState(etat?.actifBrut ?? 500000);
  const [passif, setPassif] = useState(etat?.passif ?? 20000);
  const [benefs, setBenefs] = useState<Beneficiaire[]>(() =>
    etat?.benefs?.length ? etat.benefs.map((b, i) => ({ ...nouveau(i + 1, 0), ...b })) : [nouveau(1, 50), nouveau(2, 50)],
  );

  const [valeurPP, setValeurPP] = useState(300000);
  const [ageUsufruitier, setAgeUsufruitier] = useState(72);
  const dem = demembrement(valeurPP, ageUsufruitier);

  const actifNet = Math.max(0, actifBrut - passif);
  const estSuccession = operation === 'succession';
  const majBenef = (id: string, champs: Partial<Beneficiaire>) => setBenefs((bs) => bs.map((b) => (b.id === id ? { ...b, ...champs } : b)));

  const resultats = useMemo(() => {
    const av = estSuccession
      ? calculerAssuranceVie(benefs.map((b) => ({ lien: b.lien, exonerationFratrie: b.exonerationFratrie, capitalAvant70: b.avAvant70 ?? 0, primesApres70: b.avApres70 ?? 0 })))
      : [];
    return benefs.map((b, i) => {
      const part = estSuccession ? (actifNet * b.quotePart) / 100 : b.quotePart;
      const montant = part + (av[i]?.primesTaxables757B ?? 0);
      return {
        b,
        part,
        av: av[i],
        r: calculerDroits({
          operation, lien: b.lien, montant, handicap: b.handicap, donationsAnterieures: b.donationsAnterieures, donFamilialArgent: b.donFamilial,
          fractionAbattement: estSuccession ? b.fractionAbattement : undefined, exonerationFratrie: estSuccession && b.exonerationFratrie,
        }),
      };
    });
  }, [benefs, estSuccession, operation, actifNet]);

  const totalQuoteParts = benefs.reduce((s, b) => s + b.quotePart, 0);
  const totalTransmis = resultats.reduce((s, x) => s + x.part, 0);
  const totalPrelevementAV = resultats.reduce((s, x) => s + (x.av?.prelevement990I ?? 0), 0);
  const totalDroits = resultats.reduce((s, x) => s + x.r.droits, 0) + totalPrelevementAV;

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Succession & donation"
        description="Droits à payer par chaque bénéficiaire, avec les abattements et le rappel fiscal des donations des 15 dernières années."
        actions={
          <Segmented<Operation>
            auto
            value={operation}
            onChange={setOperation}
            options={[
              { value: 'succession', label: 'Succession', icon: Scroll },
              { value: 'donation', label: 'Donation', icon: Gift },
            ]}
          />
        }
      />

      <div className="split-2-1" style={{ marginBottom: 20 }}>
        {estSuccession ? (
          <div className="card">
            <CardHead icon={Landmark} ton="gold" titre="Patrimoine transmis" />
            <div className="form">
              <ChampNombre label="Actif brut" value={actifBrut} onChange={setActifBrut} suffixe="€" step={1000} hint="Forfait mobilier de 5 % et abattement de 20 % sur la résidence principale inclus" />
              <ChampNombre label="Passif déductible" value={passif} onChange={setPassif} suffixe="€" step={500} hint="Dettes, frais funéraires (dans la limite de 1 500 €)…" />
            </div>
          </div>
        ) : (
          <div className="card">
            <CardHead icon={Gift} ton="gold" titre="Donation" sousTitre="Indiquez le montant donné à chaque donataire ci-dessous." />
            <div className="callout"><Info size={16} /><span>Les donations consenties par le même donateur depuis moins de 15 ans réduisent l'abattement disponible : indiquez-les pour chaque donataire.</span></div>
          </div>
        )}
        <div className="card">
          <div className="hero-label">Total des droits</div>
          <div className="hero" style={{ fontSize: '2.4rem' }}>{euros(totalDroits)}</div>
          {totalPrelevementAV > 0 && <div style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>dont {euros(totalPrelevementAV)} de prélèvement sur l'assurance-vie</div>}
          <div style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
            sur {euros(estSuccession ? actifNet : totalTransmis)} transmis
            {totalTransmis > 0 && <> · <span style={{ whiteSpace: 'nowrap' }}>taux moyen {pct(Math.round((totalDroits / totalTransmis) * 1000) / 10)}</span></>}
          </div>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <h2>{estSuccession ? 'Héritiers et légataires' : 'Donataires'}</h2>
        <div className="spacer" />
        <button onClick={() => setBenefs((bs) => [...bs, nouveau(bs.length + 1, estSuccession ? 0 : 50000)])}><UserPlus size={16} />Ajouter</button>
      </div>
      {etat && estSuccession && (
        <div className="callout info" style={{ marginBottom: 12 }}><Info size={16} /><span>Bénéficiaires repris de la page <Link to="/heritiers">Qui hérite ?</Link> : les quotes-parts tiennent compte de la valeur de l'usufruit et de la nue-propriété.</span></div>
      )}
      {estSuccession && Math.abs(totalQuoteParts - 100) > 0.01 && (
        <div className="callout warn" style={{ marginBottom: 12 }}><Info size={16} /><span>La somme des quotes-parts fait {pct(totalQuoteParts)} au lieu de 100 %.</span></div>
      )}

      <div className="grid grid-2" style={{ alignItems: 'start', marginBottom: 20 }}>
        {resultats.map(({ b, part, av, r }) => (
          <div className="card" key={b.id}>
            <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 16 }}>
              <div className="avatar">{initiales(b.nom.split(/\s+/)[0] ?? '', b.nom.split(/\s+/)[1] ?? '')}</div>
              <input value={b.nom} onChange={(e) => majBenef(b.id, { nom: e.target.value })} aria-label="Nom du bénéficiaire" style={{ fontWeight: 600 }} />
              <button className="ghost icone" onClick={() => setBenefs((bs) => bs.filter((x) => x.id !== b.id))} title="Retirer" aria-label="Retirer"><X size={17} /></button>
            </div>
            <div className="form">
              <label className="full">Lien avec le {estSuccession ? 'défunt' : 'donateur'}
                <select value={b.lien} onChange={(e) => majBenef(b.id, { lien: e.target.value as Lien })}>
                  {LIENS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </label>
              <ChampNombre label={estSuccession ? 'Quote-part' : 'Montant donné'} value={b.quotePart} onChange={(v) => majBenef(b.id, { quotePart: v })} suffixe={estSuccession ? '%' : '€'} step={estSuccession ? 1 : 1000} />
              <ChampNombre label="Donations < 15 ans" value={b.donationsAnterieures} onChange={(v) => majBenef(b.id, { donationsAnterieures: v })} suffixe="€" step={1000} />
              {estSuccession && b.fractionAbattement !== undefined && b.fractionAbattement < 1 && (
                <div className="callout full" style={{ fontSize: '0.8rem' }}><span>Vient par représentation : {Math.round(b.fractionAbattement * 100)} % de l'abattement de son parent (art. 779 CGI).</span></div>
              )}
              <label className="check full">
                <input type="checkbox" checked={b.handicap} onChange={(e) => majBenef(b.id, { handicap: e.target.checked })} />
                <span>Personne handicapée <span className="hint">(abattement supplémentaire de 159 325 €)</span></span>
              </label>
              {estSuccession && b.lien === 'frereSoeur' && (
                <label className="check full">
                  <input type="checkbox" checked={!!b.exonerationFratrie} onChange={(e) => majBenef(b.id, { exonerationFratrie: e.target.checked })} />
                  <span>Exonération des frères et sœurs (art. 796-0 ter) <span className="hint">célibataire, veuf, divorcé ou séparé ; plus de 50 ans ou infirme ; domicilié avec le défunt pendant les 5 ans précédant le décès</span></span>
                </label>
              )}
              {estSuccession && (
                <details className="full">
                  <summary><ShieldCheck size={16} />Assurance-vie {(b.avAvant70 || b.avApres70) ? '(renseignée)' : ''}</summary>
                  <div className="form" style={{ marginTop: 10 }}>
                    <ChampNombre label="Capital reçu, primes versées avant 70 ans" value={b.avAvant70 ?? 0} onChange={(v) => majBenef(b.id, { avAvant70: v })} suffixe="€" step={1000} hint="Art. 990 I : abattement de 152 500 €, puis 20 % et 31,25 %" />
                    <ChampNombre label="Primes versées après 70 ans" value={b.avApres70 ?? 0} onChange={(v) => majBenef(b.id, { avApres70: v })} suffixe="€" step={1000} hint="Art. 757 B : droits de succession au-delà de 30 500 € (tous bénéficiaires)" />
                  </div>
                </details>
              )}
              {!estSuccession && (
                <label className="check full">
                  <input type="checkbox" checked={b.donFamilial} onChange={(e) => majBenef(b.id, { donFamilial: e.target.checked })} />
                  <span>Don de somme d'argent (art. 790 G) <span className="hint">donateur de moins de 80 ans, bénéficiaire majeur</span></span>
                </label>
              )}
            </div>

            <hr className="divider" />
            <table className="detail-table">
              <tbody>
                <tr><td>Part reçue</td><td className="num">{euros(part)}</td></tr>
                {!!av?.primesTaxables757B && <tr><td>Assurance-vie, primes après 70 ans taxables</td><td className="num">+ {euros(av.primesTaxables757B)}</td></tr>}
                <tr><td>Abattement utilisé</td><td className="num">{r.exonere ? <span className="badge ok">Exonéré</span> : `− ${euros(Math.min(r.abattementDisponible, part + (av?.primesTaxables757B ?? 0)))}`}</td></tr>
                <tr><td>Base taxable</td><td className="num">{euros(r.baseTaxable)}</td></tr>
                <tr className={av?.prelevement990I ? '' : 'total'}><td>Droits de succession</td><td className="num">{euros(r.droits)}</td></tr>
                {!!av?.prelevement990I && (
                  <>
                    <tr><td>Prélèvement assurance-vie (art. 990 I)</td><td className="num">{euros(av.prelevement990I)}</td></tr>
                    <tr className="total"><td>Total à payer</td><td className="num">{euros(r.droits + av.prelevement990I)}</td></tr>
                  </>
                )}
                {av?.exonere && (b.avAvant70 || b.avApres70) ? <tr><td>Assurance-vie</td><td className="num"><span className="badge ok">Exonérée</span></td></tr> : null}
              </tbody>
            </table>
            <div className="row" style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--faint)' }}>
              <span>Taux moyen {pct(r.tauxMoyen)}</span><div className="spacer" /><span>Net reçu {euros(r.net)}</span>
            </div>
            {r.detail.length > 0 && (
              <details style={{ marginTop: 12 }}>
                <summary><ChevronRight size={16} />Détail par tranche</summary>
                <table className="detail-table">
                  <tbody>
                    {r.detail.map((l) => (
                      <tr key={l.de} className="sub"><td>{euros(l.base)}</td><td className="num taux">à {pct(l.taux)}</td><td className="num">{euros(l.montant)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <CardHead icon={Scale} titre="Démembrement de propriété" sousTitre="Barème fiscal de l'article 669 du CGI" />
        <div className="grid grid-2" style={{ alignItems: 'center' }}>
          <div className="form">
            <ChampNombre label="Valeur en pleine propriété" value={valeurPP} onChange={setValeurPP} suffixe="€" step={1000} />
            <ChampNombre label="Âge de l'usufruitier" value={ageUsufruitier} onChange={setAgeUsufruitier} suffixe="ans" />
          </div>
          <div>
            <div className="repartition" role="img" aria-label={`Usufruit ${dem.tauxUsufruit} % : ${euros(dem.usufruit)} ; nue-propriété ${dem.tauxNuePropriete} % : ${euros(dem.nuePropriete)}`} style={{ marginTop: 0 }}>
              <div style={{ width: `${dem.tauxUsufruit}%`, background: 'var(--series-1)' }} />
              <div style={{ width: `${dem.tauxNuePropriete}%`, background: 'var(--series-2)' }} />
            </div>
            <div className="legende">
              <div className="legende-item"><span className="pastille" style={{ background: 'var(--series-1)' }} /><span className="nom">Usufruit</span><span className="val">{euros(dem.usufruit)}</span><span className="part">{dem.tauxUsufruit} %</span></div>
              <div className="legende-item"><span className="pastille" style={{ background: 'var(--series-2)' }} /><span className="nom">Nue-propriété</span><span className="val">{euros(dem.nuePropriete)}</span><span className="part">{dem.tauxNuePropriete} %</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="callout">
        <Info size={16} />
        <span>
          Représentation : gérée quand les bénéficiaires viennent de la page « Qui hérite ? ». Assurance-vie : contrats « vie-génération »
          (abattement supplémentaire de 20 %) et contrats antérieurs au 20 novembre 1991 non distingués. Non pris en compte : réductions pour charges de famille. Droits arrondis à l'euro.
        </span>
      </div>
    </>
  );
}
