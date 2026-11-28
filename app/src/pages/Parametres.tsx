import { useRef } from 'react';
import { Building, DatabaseBackup, Download, ShieldCheck, Upload } from 'lucide-react';
import { CardHead, PageHeader } from '../components/ui';
import { exporterDonnees, importerDonnees, useDossiers, useEtude } from '../lib/store';

export default function Parametres() {
  const [etude, setEtude] = useEtude();
  const [dossiers] = useDossiers();
  const input = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof etude, v: string) => setEtude((e) => ({ ...e, [k]: v }));

  return (
    <>
      <PageHeader eyebrow="Étude" titre="Paramètres" description="Ces informations sont reprises automatiquement dans les courriers et les actes." />
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <CardHead icon={Building} titre="Informations de l'étude" sousTitre="Enregistrées automatiquement" />
          <div className="form">
            <label className="full">Notaire<input value={etude.nomNotaire} onChange={(e) => set('nomNotaire', e.target.value)} placeholder="Maître Jeanne DURAND" /></label>
            <label className="full">Nom de l'office<input value={etude.etude} onChange={(e) => set('etude', e.target.value)} placeholder="Office notarial de …" /></label>
            <label className="full">Adresse<input value={etude.adresse} onChange={(e) => set('adresse', e.target.value)} placeholder="12 rue de la République, 69002 Lyon" /></label>
            <label>Ville<input value={etude.ville} onChange={(e) => set('ville', e.target.value)} placeholder="Lyon" /></label>
            <label>Téléphone<input type="tel" value={etude.telephone} onChange={(e) => set('telephone', e.target.value)} /></label>
          </div>
        </div>
        <div className="card">
          <CardHead icon={DatabaseBackup} ton="gold" titre="Sauvegarde" sousTitre={`${dossiers.length} dossier(s) sur cet ordinateur`} />
          <div className="callout" style={{ marginBottom: 18 }}>
            <ShieldCheck size={16} />
            <span>Vos données sont enregistrées uniquement dans ce navigateur. Vider les données de navigation efface les dossiers : exportez une sauvegarde régulièrement, par exemple chaque semaine.</span>
          </div>
          <div className="row">
            <button className="primary" onClick={exporterDonnees}><Download size={16} />Exporter une sauvegarde</button>
            <button onClick={() => input.current?.click()}><Upload size={16} />Restaurer</button>
            <input ref={input} type="file" accept="application/json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!confirm('La restauration remplace les dossiers actuels. Continuer ?')) return;
              try {
                await importerDonnees(f);
                alert('Sauvegarde restaurée.');
              } catch (err) {
                alert(`Échec de la restauration : ${(err as Error).message}`);
              }
              e.target.value = '';
            }} />
          </div>
        </div>
      </div>
    </>
  );
}
