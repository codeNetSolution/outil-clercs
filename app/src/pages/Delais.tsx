import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Gavel, Home, Scroll } from 'lucide-react';
import GenerateurDelais, { type ParametresDelais, type TypeDelais } from '../components/GenerateurDelais';
import { CardHead, PageHeader, Segmented } from '../components/ui';
import { uid, useDossiers } from '../lib/store';
import type { DelaiCalcule } from '../lib/delais';

export default function Delais() {
  const [type, setType] = useState<TypeDelais>('vente');
  const [valeur, setValeur] = useState<ParametresDelais>({});
  const [dossiers, setDossiers] = useDossiers();
  const [cible, setCible] = useState('');
  const nav = useNavigate();
  const compatibles = dossiers.filter((d) => d.type === type && d.statut !== 'clos');

  const ajouter = (delais: DelaiCalcule[]) => {
    if (!cible) return;
    setDossiers((ds) =>
      ds.map((d) => {
        if (d.id !== cible) return d;
        const echeances = [...d.echeances];
        for (const dl of delais) {
          const i = echeances.findIndex((e) => e.libelle === dl.libelle);
          if (i >= 0) echeances[i] = { ...echeances[i], date: dl.date };
          else echeances.push({ id: uid(), libelle: dl.libelle, date: dl.date, faite: false });
        }
        return { ...d, echeances, parametresDelais: { ...d.parametresDelais, ...valeur } };
      }),
    );
    nav(`/dossiers/${cible}`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Calculs"
        titre="Délais"
        description="Calculez les dates limites d'une vente ou d'une succession, avec report automatique des week-ends et jours fériés quand la loi le prévoit."
        actions={
          <Segmented<TypeDelais>
            auto
            value={type}
            onChange={setType}
            options={[
              { value: 'vente', label: 'Vente', icon: Home },
              { value: 'succession', label: 'Succession', icon: Scroll },
            ]}
          />
        }
      />
      <div className="card" style={{ marginBottom: 16 }}>
        <CardHead icon={type === 'vente' ? Gavel : CalendarClock} ton="gold" titre={type === 'vente' ? 'Délais de la vente' : 'Délais de la succession'} />
        <GenerateurDelais type={type} valeur={valeur} onChange={setValeur} onAjouter={cible ? ajouter : undefined} libelleAjouter="Ajouter au dossier choisi" />
      </div>
      {compatibles.length > 0 && (
        <div className="card">
          <div className="row">
            <label style={{ flex: '1 1 280px' }}>
              Reporter ces délais dans un dossier
              <select value={cible} onChange={(e) => setCible(e.target.value)}>
                <option value="">Choisir un dossier…</option>
                {compatibles.map((d) => <option key={d.id} value={d.id}>{d.reference} · {d.intitule || 'Sans intitulé'}</option>)}
              </select>
            </label>
          </div>
          <p className="note" style={{ marginBottom: 0 }}>Après le choix d'un dossier, le bouton « Ajouter au dossier choisi » apparaît sous la chronologie.</p>
        </div>
      )}
    </>
  );
}
