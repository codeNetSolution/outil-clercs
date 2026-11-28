import { Link, useNavigate } from 'react-router-dom';
import {
  AlarmClock,
  ArrowRight,
  Calculator,
  CalendarCheck,
  FilePlus2,
  FileSignature,
  FileWarning,
  FolderOpen,
  PenLine,
  Users,
} from 'lucide-react';
import { CardHead, PageHeader, Progression, Stat, Vide, BadgeStatut } from '../components/ui';
import { TYPES_DOSSIER, useDossiers, useEtude } from '../lib/store';

const RACCOURCIS = [
  { to: '/dossiers?nouveau=1', icon: FilePlus2, titre: 'Nouveau dossier', texte: 'Vente, succession, donation' },
  { to: '/frais', icon: Calculator, titre: 'Frais d\'acquisition', texte: 'Estimer les frais d\'une vente' },
  { to: '/succession', icon: Users, titre: 'Droits de succession', texte: 'Abattements et barèmes' },
  { to: '/actes', icon: FileSignature, titre: 'Rédiger un courrier', texte: 'Modèles pré-remplis' },
];

export default function Accueil() {
  const [dossiers] = useDossiers();
  const [etude] = useEtude();
  const nav = useNavigate();
  const actifs = dossiers.filter((d) => d.statut !== 'clos' && d.statut !== 'signe');
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const dans14j = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);

  const echeances = actifs
    .flatMap((d) => d.echeances.filter((e) => !e.faite && e.date <= dans14j).map((e) => ({ ...e, dossier: d })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const enRetard = echeances.filter((e) => e.date < aujourdhui).length;

  const incomplets = actifs
    .map((d) => ({ d, recues: d.pieces.filter((p) => p.recue).length }))
    .filter((x) => x.recues < x.d.pieces.length)
    .sort((a, b) => a.recues / a.d.pieces.length - b.recues / b.d.pieces.length);

  const prets = actifs.filter((d) => d.statut === 'pret_signature');
  const heure = new Date().getHours();
  const salut = heure < 18 ? 'Bonjour' : 'Bonsoir';

  return (
    <>
      <PageHeader
        eyebrow={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        titre={salut}
        description={etude.etude ? `Voici l'essentiel de vos dossiers à ${etude.etude}.` : "Voici l'essentiel de vos dossiers en cours."}
      />

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <Stat icon={FolderOpen} label="Dossiers en cours" valeur={actifs.length} hint={`${dossiers.length} au total`} />
        <Stat icon={AlarmClock} ton="warn" label="Échéances sous 14 jours" valeur={echeances.length} hint={enRetard ? `dont ${enRetard} en retard` : 'aucune en retard'} />
        <Stat icon={FileWarning} ton="gold" label="Dossiers incomplets" valeur={incomplets.length} hint="pièces à réclamer" />
        <Stat icon={PenLine} ton="ok" label="Prêts pour signature" valeur={prets.length} />
      </div>

      <h3>Accès rapide</h3>
      <div className="grid grid-4" style={{ marginBottom: 28 }}>
        {RACCOURCIS.map(({ to, icon: Icon, titre, texte }) => (
          <Link key={to} to={to} className="quick">
            <div className="chip-icon"><Icon size={18} /></div>
            <div><strong>{titre}</strong><span>{texte}</span></div>
            <ArrowRight size={16} className="fleche" />
          </Link>
        ))}
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <CardHead icon={CalendarCheck} titre="Échéances à venir" sousTitre="Les 14 prochains jours" />
          {echeances.length === 0 ? (
            <Vide icon={CalendarCheck} titre="Rien à signaler" texte="Aucune échéance dans les 14 prochains jours." />
          ) : (
            <div className="table-wrap">
              <table>
                <tbody>
                  {echeances.map((e) => (
                    <tr key={e.id} className="cliquable" onClick={() => nav(`/dossiers/${e.dossier.id}`)}>
                      <td style={{ width: 90, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                        {new Date(e.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{e.libelle}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--faint)' }}>{e.dossier.reference} · {e.dossier.intitule || 'Sans intitulé'}</div>
                      </td>
                      <td className="num">
                        {e.date < aujourdhui ? <span className="badge danger">En retard</span> : e.date === aujourdhui ? <span className="badge warn">Aujourd'hui</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <CardHead icon={FileWarning} ton="gold" titre="Pièces à réclamer" sousTitre="Dossiers les moins complets en premier" />
          {incomplets.length === 0 ? (
            <Vide
              icon={FolderOpen}
              titre={dossiers.length ? 'Tous les dossiers sont complets' : 'Aucun dossier pour le moment'}
              texte={dossiers.length ? undefined : 'Créez votre premier dossier pour suivre les pièces et les échéances.'}
              action={!dossiers.length && <Link className="btn primary" to="/dossiers?nouveau=1"><FilePlus2 size={16} />Créer un dossier</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table>
                <tbody>
                  {incomplets.slice(0, 8).map(({ d, recues }) => (
                    <tr key={d.id} className="cliquable" onClick={() => nav(`/dossiers/${d.id}`)}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.reference} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>{d.intitule}</span></div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--faint)' }}>{TYPES_DOSSIER[d.type]}</div>
                      </td>
                      <td style={{ width: 130 }}><Progression valeur={recues} total={d.pieces.length} /></td>
                      <td className="num"><BadgeStatut statut={d.statut} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
