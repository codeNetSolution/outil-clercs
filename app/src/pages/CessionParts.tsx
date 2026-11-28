import { useMemo, useState } from 'react';
import { Building2, Briefcase, Info, LineChart, SlidersHorizontal } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { droitsCessionTitres, type TypeTitres } from '../lib/fraisActes';

const DESCRIPTIONS: Record<TypeTitres, string> = {
  spi: "Société à prépondérance immobilière (SCI, SARL… dont l'actif est principalement immobilier en France) : 5 % du prix, sans abattement. Depuis la loi du 25 juin 2026, la cession doit être constatée par un acte présentant un haut niveau de sécurité juridique.",
  parts: "Parts sociales d'une société non immobilière (SARL, SNC…) : 3 % après un abattement de 23 000 € réparti au prorata des parts cédées.",
  actions: 'Actions de société non immobilière (SA, SAS…) : 0,1 % du prix.',
};

export default function CessionParts() {
  const [type, setType] = useState<TypeTitres>('spi');
  const [prix, setPrix] = useState(150000);
  const [cedees, setCedees] = useState(50);
  const [total, setTotal] = useState(100);
  const r = useMemo(() => droitsCessionTitres({ type, prix, partsCedees: cedees, partsTotal: total }), [type, prix, cedees, total]);

  return (
    <>
      <PageHeader eyebrow="Calculs" titre="Cession de parts ou d'actions" description="Droits d'enregistrement dus par l'acquéreur lors de la cession de droits sociaux (art. 726 du CGI)." />
      <div className="split">
        <div className="card">
          <CardHead icon={SlidersHorizontal} titre="Paramètres" />
          <div className="form">
            <label className="full">
              Nature des titres
              <Segmented<TypeTitres>
                value={type}
                onChange={setType}
                options={[
                  { value: 'spi', label: 'Société immobilière', icon: Building2 },
                  { value: 'parts', label: 'Parts sociales', icon: Briefcase },
                  { value: 'actions', label: 'Actions', icon: LineChart },
                ]}
              />
              <span className="hint">{DESCRIPTIONS[type]}</span>
            </label>
            <ChampNombre label="Prix de cession" value={prix} onChange={setPrix} suffixe="€" step={1000} />
            {type === 'parts' && (
              <>
                <ChampNombre label="Nombre de parts cédées" value={cedees} onChange={setCedees} suffixe="parts" />
                <ChampNombre label="Nombre total de parts" value={total} onChange={setTotal} suffixe="parts" />
              </>
            )}
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <div className="hero-label">Droits d'enregistrement</div>
            <div className="hero">{euros(r.droits)}</div>
            <table className="detail-table" style={{ marginTop: 10 }}>
              <tbody>
                <tr><td>Prix de cession</td><td /><td className="num">{euros(prix)}</td></tr>
                {r.abattement > 0 && <tr><td>Abattement</td><td className="num taux">23 000 € × {cedees}/{total}</td><td className="num">− {euros(r.abattement)}</td></tr>}
                <tr><td>Base taxable</td><td /><td className="num">{euros(r.base)}</td></tr>
                <tr><td>Taux</td><td /><td className="num">{pct(r.taux)}</td></tr>
                {r.minimumApplique && <tr><td colSpan={3}><span className="badge warn">Minimum de perception de 25 € appliqué (art. 674 CGI)</span></td></tr>}
                <tr className="total"><td>Droits</td><td /><td className="num">{euros(r.droits)}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              La qualification de société à prépondérance immobilière doit être vérifiée pour chaque société. Non pris en compte : exonérations
              particulières (rachat par une société de ses propres titres, opérations de restructuration…) et émoluments de l'acte.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
