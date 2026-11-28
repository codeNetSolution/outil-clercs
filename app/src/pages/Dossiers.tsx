import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, FilePlus2, FolderOpen, Gift, Home, Scroll, Search, X, type LucideIcon } from 'lucide-react';
import { BadgeStatut, PageHeader, Progression, Vide } from '../components/ui';
import { nouveauDossier, STATUTS, TYPES_DOSSIER, useDossiers, type Statut, type TypeDossier } from '../lib/store';

export const ICONE_TYPE: Record<TypeDossier, LucideIcon> = {
  vente: Home,
  succession: Scroll,
  donation: Gift,
  autre: Briefcase,
};

const DESCRIPTION_TYPE: Record<TypeDossier, string> = {
  vente: 'Compromis, acte de vente, formalités',
  succession: 'Notoriété, déclaration, attestation',
  donation: 'Donation simple ou partage',
  autre: 'Tout autre type de dossier',
};

export default function Dossiers() {
  const [dossiers, setDossiers] = useDossiers();
  const [params, setParams] = useSearchParams();
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<Statut | 'actifs' | ''>('actifs');
  const nav = useNavigate();
  const creation = params.get('nouveau') === '1';
  const setCreation = (v: boolean) => setParams(v ? { nouveau: '1' } : {}, { replace: true });

  const creer = (type: TypeDossier) => {
    const prefixe = `${new Date().getFullYear()}-`;
    const numero =
      dossiers
        .filter((d) => d.reference.startsWith(prefixe))
        .reduce((max, d) => Math.max(max, parseInt(d.reference.slice(prefixe.length), 10) || 0), 0) + 1;
    const d = nouveauDossier(type, numero);
    setDossiers((ds) => [d, ...ds]);
    nav(`/dossiers/${d.id}`);
  };

  const liste = useMemo(() => {
    const q = recherche.toLowerCase();
    return dossiers.filter((d) => {
      if (filtreStatut === 'actifs' && (d.statut === 'clos' || d.statut === 'signe')) return false;
      if (filtreStatut && filtreStatut !== 'actifs' && d.statut !== filtreStatut) return false;
      if (!q) return true;
      return [d.reference, d.intitule, ...d.parties.map((p) => `${p.nom} ${p.prenoms}`), d.bien.commune]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [dossiers, recherche, filtreStatut]);

  return (
    <>
      <PageHeader
        eyebrow="Suivi"
        titre="Dossiers"
        description={`${dossiers.length} dossier${dossiers.length > 1 ? 's' : ''} enregistré${dossiers.length > 1 ? 's' : ''} sur cet ordinateur.`}
        actions={!creation && <button className="primary" onClick={() => setCreation(true)}><FilePlus2 size={16} />Nouveau dossier</button>}
      />

      {creation && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--primary)' }}>
          <div className="row" style={{ marginBottom: 16 }}>
            <h2>Quel type de dossier ?</h2>
            <div className="spacer" />
            <button className="ghost icone" onClick={() => setCreation(false)} aria-label="Annuler"><X size={18} /></button>
          </div>
          <div className="grid grid-4">
            {(Object.keys(TYPES_DOSSIER) as TypeDossier[]).map((t) => {
              const Icon = ICONE_TYPE[t];
              return (
                <button key={t} className="quick" style={{ textAlign: 'left', whiteSpace: 'normal', minHeight: 0 }} onClick={() => creer(t)}>
                  <div className="chip-icon gold"><Icon size={18} /></div>
                  <div><strong>{TYPES_DOSSIER[t]}</strong><span>{DESCRIPTION_TYPE[t]}</span></div>
                </button>
              );
            })}
          </div>
          <p className="note" style={{ marginBottom: 0 }}>La liste des pièces à réunir est préparée automatiquement selon le type choisi.</p>
        </div>
      )}

      <div className="card" style={{ paddingBottom: liste.length ? 4 : 22 }}>
        <div className="row" style={{ marginBottom: 16 }}>
          <div className="affix" style={{ flex: '1 1 260px', maxWidth: 420 }}>
            <span style={{ borderLeft: 'none', borderRight: '1px solid var(--border)', order: -1 }}><Search size={15} /></span>
            <input placeholder="Rechercher une référence, un client, une commune…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
          </div>
          <select value={filtreStatut} onChange={(e) => setFiltreStatut(e.target.value as Statut | 'actifs' | '')} style={{ width: 'auto' }}>
            <option value="actifs">Dossiers en cours</option>
            <option value="">Tous les dossiers</option>
            {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        {liste.length === 0 ? (
          dossiers.length === 0 ? (
            <Vide icon={FolderOpen} titre="Aucun dossier pour le moment" texte="Créez un dossier pour suivre les parties, les pièces à réunir et les échéances."
              action={<button className="primary" onClick={() => setCreation(true)}><FilePlus2 size={16} />Créer mon premier dossier</button>} />
          ) : (
            <Vide icon={Search} titre="Aucun résultat" texte="Modifiez la recherche ou le filtre de statut." />
          )
        ) : (
          <div className="table-wrap">
            <table className="large">
              <thead>
                <tr><th>Dossier</th><th>Parties</th><th style={{ width: 150 }}>Pièces</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {liste.map((d) => {
                  const Icon = ICONE_TYPE[d.type];
                  const noms = d.parties.map((p) => p.nom.toUpperCase()).filter(Boolean);
                  return (
                    <tr key={d.id} className="cliquable" onClick={() => nav(`/dossiers/${d.id}`)}>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
                          <div className="chip-icon" style={{ width: 32, height: 32 }}><Icon size={16} /></div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{d.intitule || 'Sans intitulé'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--faint)' }}>{d.reference} · {TYPES_DOSSIER[d.type]}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: noms.length ? undefined : 'var(--faint)' }}>{noms.join(', ') || '—'}</td>
                      <td><Progression valeur={d.pieces.filter((p) => p.recue).length} total={d.pieces.length} /></td>
                      <td><BadgeStatut statut={d.statut} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
