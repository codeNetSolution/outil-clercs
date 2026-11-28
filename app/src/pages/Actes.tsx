import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, FileDown, FilePlus2, FolderOpen, ListChecks, PencilLine, Printer, RotateCcw, Trash2, Info } from 'lucide-react';
import { CardHead, PageHeader, Progression } from '../components/ui';
import { exporterDocx, imprimer } from '../lib/export';
import { extraireChamps, MODELES_DEFAUT, remplir, valeursDepuisDossier, type ModeleActe } from '../lib/modeles';
import { uid, useDossiers, useEtude, useModeles } from '../lib/store';

/** Libellé lisible d'un champ technique : « acquereur.prenoms » → « Acquéreur · prénoms ». */
const LIBELLES: Record<string, string> = {
  etude: 'Étude', dossier: 'Dossier', bien: 'Bien', client: 'Client', vendeur: 'Vendeur', acquereur: 'Acquéreur',
  date: 'Date', lieu: 'Lieu', heure: 'Heure', montant: 'Montant', heritier: 'Héritier', donateur: 'Donateur', donataire: 'Donataire', defunt: 'Défunt',
  nomNotaire: 'nom du notaire', prenoms: 'prénoms', identite: 'identité complète', prixLettres: 'prix en lettres', piecesManquantes: 'pièces manquantes',
  reference: 'référence', intitule: 'intitulé', civilite: 'civilité', adresse: 'adresse', commune: 'commune', cadastre: 'cadastre', description: 'désignation',
  prix: 'prix', nom: 'nom', ville: 'ville', jour: 'du jour', signature: 'de signature', acte: "de l'acte", provision: 'de la provision',
};
const libelle = (cle: string) => {
  if (cle === 'etude.etude') return "Étude · nom de l'office";
  const [groupe, ...reste] = cle.split('.');
  const g = LIBELLES[groupe] ?? groupe;
  const r = reste.map((x) => LIBELLES[x] ?? x).join(' ');
  return r ? `${g} · ${r}` : g;
};

export default function Actes() {
  const [params, setParams] = useSearchParams();
  const [modeles, setModeles] = useModeles();
  const [dossiers] = useDossiers();
  const [etude] = useEtude();

  const dossierId = params.get('dossier') ?? '';
  const modeleId = params.get('modele') ?? modeles[0]?.id ?? '';
  const dossier = dossiers.find((d) => d.id === dossierId);
  const modele = modeles.find((m) => m.id === modeleId);

  const [mode, setMode] = useState<'remplir' | 'editer'>('remplir');
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    setValeurs(valeursDepuisDossier(dossier, etude));
  }, [dossierId, modeleId]); // eslint-disable-line react-hooks/exhaustive-deps

  const champs = useMemo(() => (modele ? extraireChamps(modele.contenu) : []), [modele]);
  const texte = modele ? remplir(modele.contenu, valeurs) : '';
  const remplis = champs.filter((c) => valeurs[c]?.trim()).length;

  const categories = useMemo(() => [...new Set(modeles.map((m) => m.categorie))], [modeles]);

  const choisir = (cle: string, val: string) => {
    const p = new URLSearchParams(params);
    if (val) p.set(cle, val);
    else p.delete(cle);
    setParams(p, { replace: true });
  };

  const majModele = (champs: Partial<ModeleActe>) => setModeles((ms) => ms.map((m) => (m.id === modeleId ? { ...m, ...champs } : m)));

  const nouveauModele = () => {
    const m: ModeleActe = { id: uid(), titre: 'Nouveau modèle', categorie: 'Personnalisé', contenu: 'Bonjour {{client.civilite}} {{client.nom}},\n\n' };
    setModeles((ms) => [...ms, m]);
    choisir('modele', m.id);
    setMode('editer');
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      alert('Copie impossible dans ce navigateur.');
    }
  };

  const titreFichier = `${modele?.titre ?? 'Document'}${dossier ? ` - ${dossier.reference}` : ''}`;

  return (
    <>
      <PageHeader
        eyebrow="Rédaction"
        titre="Actes & courriers"
        description="Choisissez un modèle et un dossier : les informations connues sont reportées automatiquement dans le document."
        actions={<button onClick={nouveauModele}><FilePlus2 size={16} />Nouveau modèle</button>}
      />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="form" style={{ alignItems: 'end' }}>
          <label>Modèle
            <select value={modeleId} onChange={(e) => choisir('modele', e.target.value)}>
              {categories.map((c) => (
                <optgroup key={c} label={c}>
                  {modeles.filter((m) => m.categorie === c).map((m) => <option key={m.id} value={m.id}>{m.titre}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label>Dossier
            <select value={dossierId} onChange={(e) => choisir('dossier', e.target.value)}>
              <option value="">Aucun : saisie libre</option>
              {dossiers.map((d) => <option key={d.id} value={d.id}>{d.reference} · {d.intitule || 'Sans intitulé'}</option>)}
            </select>
          </label>
          <div>
            <button className={mode === 'editer' ? 'primary' : ''} onClick={() => setMode(mode === 'remplir' ? 'editer' : 'remplir')} style={{ width: '100%' }}>
              {mode === 'remplir' ? <><PencilLine size={16} />Modifier le modèle</> : <><Check size={16} />Terminer la modification</>}
            </button>
          </div>
        </div>
      </div>

      {modele && mode === 'editer' && (
        <div className="card">
          <CardHead icon={PencilLine} titre="Modifier le modèle" sousTitre="Les modifications sont enregistrées automatiquement." />
          <div className="form">
            <label>Titre<input value={modele.titre} onChange={(e) => majModele({ titre: e.target.value })} /></label>
            <label>Catégorie<input value={modele.categorie} onChange={(e) => majModele({ categorie: e.target.value })} /></label>
            <label className="full">
              Contenu
              <span className="hint">Écrivez les champs à remplir entre doubles accolades, par exemple {'{{vendeur.nom}}'}, {'{{bien.prix}}'} ou {'{{montant.provision}}'}.</span>
              <textarea rows={22} value={modele.contenu} onChange={(e) => majModele({ contenu: e.target.value })} style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.85rem' }} />
            </label>
          </div>
          <div className="callout info" style={{ marginTop: 16 }}>
            <Info size={16} />
            <span>
              Champs remplis automatiquement : <code>dossier.reference</code> <code>dossier.intitule</code> <code>dossier.piecesManquantes</code>{' '}
              <code>bien.adresse</code> <code>bien.commune</code> <code>bien.cadastre</code> <code>bien.description</code> <code>bien.prix</code> <code>bien.prixLettres</code>{' '}
              <code>etude.nomNotaire</code> <code>etude.adresse</code> <code>etude.ville</code> <code>date.jour</code>. Pour chaque partie, selon son rôle
              (<code>vendeur</code>, <code>acquereur</code>, <code>heritier</code>, <code>donateur</code>… ou <code>client</code> pour la première) :{' '}
              <code>.nom</code> <code>.prenoms</code> <code>.civilite</code> <code>.adresse</code> <code>.profession</code> <code>.identite</code>.
            </span>
          </div>
          <div className="row" style={{ marginTop: 16 }}>
            <div className="spacer" />
            {MODELES_DEFAUT.some((m) => m.id === modele.id) ? (
              <button onClick={() => majModele({ ...MODELES_DEFAUT.find((m) => m.id === modele.id)! })}><RotateCcw size={16} />Restaurer l'original</button>
            ) : (
              <button className="danger" onClick={() => {
                if (!confirm('Supprimer ce modèle ?')) return;
                setModeles((ms) => ms.filter((m) => m.id !== modele.id));
                choisir('modele', '');
                setMode('remplir');
              }}><Trash2 size={16} />Supprimer le modèle</button>
            )}
          </div>
        </div>
      )}

      {modele && mode === 'remplir' && (
        <div className="split">
          <div className="card">
            <CardHead icon={ListChecks} titre="Informations à compléter" sousTitre={dossier ? `Pré-rempli depuis ${dossier.reference}` : 'Aucun dossier sélectionné'} />
            <div style={{ marginBottom: 18 }}><Progression valeur={remplis} total={champs.length} /></div>
            {!dossier && dossiers.length > 0 && (
              <div className="callout" style={{ marginBottom: 16 }}><FolderOpen size={16} /><span>Sélectionnez un dossier ci-dessus pour remplir automatiquement les noms, adresses et le bien.</span></div>
            )}
            <div className="form" style={{ gridTemplateColumns: '1fr' }}>
              {champs.map((c) => {
                const multi = (valeurs[c] ?? '').includes('\n') || c.endsWith('identite') || c.endsWith('description') || c.endsWith('piecesManquantes');
                const vide = !valeurs[c]?.trim();
                return (
                  <label key={c}>
                    <span className="row" style={{ gap: 6 }}>{libelle(c)} {vide && <span className="badge warn nodot" style={{ padding: '1px 7px' }}>à remplir</span>}</span>
                    {multi ? (
                      <textarea rows={3} value={valeurs[c] ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, [c]: e.target.value }))} />
                    ) : (
                      <input value={valeurs[c] ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, [c]: e.target.value }))} />
                    )}
                  </label>
                );
              })}
            </div>
          </div>
          <div className="stack sticky">
            <div className="row">
              <h2>Aperçu</h2>
              <div className="spacer" />
              <button className="ghost" onClick={copier}>{copie ? <><Check size={16} />Copié</> : <><Copy size={16} />Copier</>}</button>
              <button onClick={() => imprimer(titreFichier, texte)}><Printer size={16} />PDF</button>
              <button className="primary" onClick={() => exporterDocx(titreFichier, texte)}><FileDown size={16} />Word</button>
            </div>
            <div className="papier-wrap">
              <Apercu contenu={modele.contenu} valeurs={valeurs} />
            </div>
            <p className="note" style={{ marginTop: 0 }}>Trame indicative : relisez et adaptez le document avant tout envoi ou signature.</p>
          </div>
        </div>
      )}
    </>
  );
}

/** Aperçu sur « papier », qui surligne les champs remplis et ceux encore vides. */
function Apercu({ contenu, valeurs }: { contenu: string; valeurs: Record<string, string> }) {
  const morceaux = contenu.split(/(\{\{\s*[\w.]+\s*\}\})/g);
  return (
    <div className="papier">
      {morceaux.map((m, i) => {
        const match = m.match(/^\{\{\s*([\w.]+)\s*\}\}$/);
        if (!match) return <span key={i}>{m}</span>;
        const v = valeurs[match[1]]?.trim();
        return v ? <span key={i} className="rempli">{v}</span> : <span key={i} className="manquant">{libelle(match[1])}</span>;
      })}
    </div>
  );
}
