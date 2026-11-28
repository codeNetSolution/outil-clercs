import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Hourglass, Info, KeyRound, Printer, SlidersHorizontal } from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { euros, pct } from '../lib/bareme';
import { calculerViager } from '../lib/viager';

export default function Viager() {
  const [valeurLibre, setValeurLibre] = useState(300000);
  const [occupe, setOccupe] = useState(true);
  const [loyer, setLoyer] = useState(1000);
  const [age, setAge] = useState(78);
  const [esperance, setEsperance] = useState(11);
  const [taux, setTaux] = useState(3);
  const [bouquetPct, setBouquetPct] = useState(25);

  const base = useMemo(() => calculerViager({ valeurLibre, occupe, loyerMensuel: loyer, esperanceVie: esperance, tauxActualisation: taux, bouquet: 0, ageCredirentier: age }), [valeurLibre, occupe, loyer, esperance, taux, age]);
  const bouquet = Math.round((base.valeurOccupee * bouquetPct) / 100);
  const r = useMemo(() => calculerViager({ valeurLibre, occupe, loyerMensuel: loyer, esperanceVie: esperance, tauxActualisation: taux, bouquet, ageCredirentier: age }), [valeurLibre, occupe, loyer, esperance, taux, bouquet, age]);

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Viager"
        description="Valeur occupée, bouquet et rente d'une vente en viager, avec la fiscalité de la rente pour le vendeur."
        actions={<button onClick={() => window.print()} className="no-print"><Printer size={16} />Imprimer</button>}
      />

      <div className="split">
        <div className="card no-print">
          <CardHead icon={SlidersHorizontal} titre="Paramètres" />
          <div className="form">
            <ChampNombre label="Valeur du bien libre" value={valeurLibre} onChange={setValeurLibre} suffixe="€" step={1000} />
            <label>
              Type de viager
              <Segmented<'occupe' | 'libre'>
                value={occupe ? 'occupe' : 'libre'}
                onChange={(v) => setOccupe(v === 'occupe')}
                options={[{ value: 'occupe', label: 'Occupé', icon: KeyRound }, { value: 'libre', label: 'Libre' }]}
              />
            </label>
            {occupe && <ChampNombre label="Valeur locative mensuelle" value={loyer} onChange={setLoyer} suffixe="€" step={50} hint="Loyer que le bien pourrait rapporter" />}
            <ChampNombre label="Âge du vendeur (crédirentier)" value={age} onChange={setAge} suffixe="ans" />
            <ChampNombre
              label="Espérance de vie"
              value={esperance}
              onChange={setEsperance}
              suffixe="ans"
              step={0.5}
              hint="Selon l'âge et le sexe, d'après les tables de mortalité de l'INSEE. Pour un couple, retenir la plus longue." 
            />
            <ChampNombre label="Taux d'actualisation" value={taux} onChange={setTaux} suffixe="%" step={0.25} hint="Taux de rendement retenu, souvent entre 2 et 4 %" />
            <ChampNombre label="Bouquet" value={bouquetPct} onChange={(v) => setBouquetPct(Math.min(100, v))} suffixe="%" hint={`De la valeur occupée, soit ${euros(bouquet)}`} />
          </div>
        </div>

        <div className="stack sticky resultat">
          <div className="card">
            <div className="hero-label">Rente mensuelle estimée</div>
            <div className="hero">{euros(r.renteMensuelle)}</div>
            <div className="row" style={{ gap: 16, color: 'var(--muted)', fontSize: '0.86rem' }}>
              <span>Bouquet : <strong style={{ color: 'var(--ink)' }}>{euros(bouquet)}</strong></span>
              <span>Rente annuelle : <strong style={{ color: 'var(--ink)' }}>{euros(r.renteAnnuelle)}</strong></span>
            </div>
            <div className="callout info" style={{ marginTop: 14 }}>
              <Hourglass size={16} />
              <span>Pour le vendeur, seuls <strong>{r.fractionImposable} %</strong> de la rente sont imposables, selon son âge à l'entrée en jouissance (art. 158-6 CGI). Ce pourcentage reste fixe ensuite.</span>
            </div>
          </div>

          <div className="card">
            <details open>
              <summary><ChevronRight size={16} />Détail du calcul</summary>
              <table className="detail-table" style={{ marginTop: 10 }}>
                <tbody>
                  <tr className="groupe"><td>Valeur libre</td><td /><td className="num">{euros(valeurLibre)}</td></tr>
                  {occupe && <tr className="sub"><td>Droit d'usage du vendeur</td><td className="num taux">loyer × {r.facteur.toLocaleString('fr-FR')}</td><td className="num">− {euros(r.droitUsage)}</td></tr>}
                  <tr className="groupe"><td>Valeur occupée</td><td className="num taux">{occupe ? `décote ${pct(r.decote)}` : ''}</td><td className="num">{euros(r.valeurOccupee)}</td></tr>
                  <tr className="sub"><td>Bouquet</td><td className="num taux">{pct(bouquetPct)}</td><td className="num">− {euros(bouquet)}</td></tr>
                  <tr className="groupe"><td>Capital converti en rente</td><td /><td className="num">{euros(r.capitalRente)}</td></tr>
                  <tr className="sub"><td>Rente annuelle</td><td className="num taux">capital ÷ {r.facteur.toLocaleString('fr-FR')}</td><td className="num">{euros(r.renteAnnuelle)}</td></tr>
                  <tr className="total"><td>Rente mensuelle</td><td /><td className="num">{euros(r.renteMensuelle)}</td></tr>
                </tbody>
              </table>
              {occupe && (
                <p className="note">
                  Valeur fiscale du droit d'usage et d'habitation (60 % de l'usufruit, art. 669 II CGI) : {euros(r.duhFiscal)}, soit une valeur occupée fiscale de {euros(r.valeurOccupeeFiscale)}.
                </p>
              )}
            </details>
            <Link className="btn" style={{ marginTop: 12 }} to={`/frais?prix=${Math.round(r.valeurOccupee)}`}>Frais d'acquisition sur la valeur occupée <ArrowRight size={15} /></Link>
          </div>

          <div className="callout" style={{ fontSize: '0.8rem' }}>
            <Info size={15} />
            <span>
              Méthode actuarielle simplifiée : la rente est calculée comme une annuité sur l'espérance de vie, au taux choisi. Les professionnels du
              viager utilisent des tables et des barèmes qui varient : ce résultat est un ordre de grandeur à confronter à une évaluation spécialisée.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
