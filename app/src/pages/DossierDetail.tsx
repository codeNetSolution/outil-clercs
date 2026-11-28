import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  ClipboardList,
  FileSignature,
  FileText,
  Info,
  MapPin,
  Plus,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ChampNombre } from '../components/Champ';
import { BadgeStatut, CardHead, initiales, PageHeader, Progression, Vide } from '../components/ui';
import { euros } from '../lib/bareme';
import { calculerFraisAcquisition, PARAMS_DEFAUT } from '../lib/fraisAcquisition';
import { departementDepuisCodePostal, trouverDepartement } from '../lib/departements';
import { nouvellePartie, STATUTS, TYPES_DOSSIER, uid, useDossiers, type Dossier, type Partie, type Statut } from '../lib/store';
import { ICONE_TYPE } from './Dossiers';
import GenerateurDelais from '../components/GenerateurDelais';
import { ENTREES_SUCCESSION_DEFAUT, ENTREES_VENTE_DEFAUT, zoneDepuisDepartement, type DelaiCalcule } from '../lib/delais';
import { Wand2 } from 'lucide-react';

const ROLES: Record<string, string[]> = {
  vente: ['Vendeur', 'Acquéreur'],
  succession: ['Défunt', 'Héritier', 'Légataire'],
  donation: ['Donateur', 'Donataire'],
  autre: ['Client'],
};

type Onglet = 'general' | 'parties' | 'pieces' | 'echeances';

export default function DossierDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [dossiers, setDossiers] = useDossiers();
  const d = dossiers.find((x) => x.id === id);
  const [onglet, setOnglet] = useState<Onglet>('general');
  const [nouvellePiece, setNouvellePiece] = useState('');

  if (!d) {
    return (
      <div className="card">
        <Vide icon={FileText} titre="Dossier introuvable" texte="Il a peut-être été supprimé." action={<Link className="btn" to="/dossiers">Retour aux dossiers</Link>} />
      </div>
    );
  }

  const maj = (f: (d: Dossier) => Dossier) => setDossiers((ds) => ds.map((x) => (x.id === d.id ? f(x) : x)));
  const majBien = (champs: Partial<Dossier['bien']>) => maj((x) => ({ ...x, bien: { ...x.bien, ...champs } }));
  const majPartie = (pid: string, champs: Partial<Partie>) =>
    maj((x) => ({ ...x, parties: x.parties.map((p) => (p.id === pid ? { ...p, ...champs } : p)) }));

  const supprimer = () => {
    if (!confirm(`Supprimer définitivement le dossier ${d.reference} ?`)) return;
    setDossiers((ds) => ds.filter((x) => x.id !== d.id));
    nav('/dossiers');
  };

  const recues = d.pieces.filter((p) => p.recue).length;
  const aFaire = d.echeances.filter((e) => !e.faite).length;
  const Icon = ICONE_TYPE[d.type];

  const onglets: { id: Onglet; label: string; icon: typeof Info; count?: string | number }[] = [
    { id: 'general', label: 'Général', icon: Info },
    { id: 'parties', label: 'Parties', icon: Users, count: d.parties.length },
    { id: 'pieces', label: 'Pièces', icon: ClipboardList, count: `${recues}/${d.pieces.length}` },
    { id: 'echeances', label: 'Échéances', icon: CalendarClock, count: aFaire },
  ];

  return (
    <>
      <PageHeader
        eyebrow={<Link to="/dossiers"><ArrowLeft size={13} />Dossiers</Link>}
        titre={d.intitule || 'Dossier sans intitulé'}
        description={
          <span className="row" style={{ gap: 8 }}>
            <Icon size={15} /> {TYPES_DOSSIER[d.type]} · Réf. {d.reference} · ouvert le {new Date(d.creeLe).toLocaleDateString('fr-FR')}
            <BadgeStatut statut={d.statut} />
          </span>
        }
        actions={
          <>
            <select value={d.statut} onChange={(e) => maj((x) => ({ ...x, statut: e.target.value as Statut }))} style={{ width: 'auto' }} aria-label="Statut du dossier">
              {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <Link className="btn primary" to={`/actes?dossier=${d.id}`}><FileSignature size={16} />Rédiger</Link>
            <button className="ghost icone danger" onClick={supprimer} title="Supprimer le dossier" aria-label="Supprimer le dossier"><Trash2 size={17} /></button>
          </>
        }
      />

      <div className="tabs" role="tablist">
        {onglets.map(({ id: oid, label, icon: I, count }) => (
          <button key={oid} role="tab" aria-selected={onglet === oid} className={onglet === oid ? 'active' : ''} onClick={() => setOnglet(oid)}>
            <I size={16} />{label}{count !== undefined && <span className="count">{count}</span>}
          </button>
        ))}
      </div>

      {onglet === 'general' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <CardHead icon={StickyNote} titre="Informations" />
            <div className="form">
              <label className="full">Intitulé<input value={d.intitule} placeholder="ex : Vente DUPONT / MARTIN" onChange={(e) => maj((x) => ({ ...x, intitule: e.target.value }))} /></label>
              <label>Référence<input value={d.reference} onChange={(e) => maj((x) => ({ ...x, reference: e.target.value }))} /></label>
              <label className="full">Notes internes<textarea rows={7} value={d.notes} placeholder="Points d'attention, échanges avec les parties…" onChange={(e) => maj((x) => ({ ...x, notes: e.target.value }))} /></label>
            </div>
          </div>
          <div className="card">
            <CardHead icon={MapPin} ton="gold" titre="Le bien" />
            <div className="form">
              <label className="full">Adresse<input value={d.bien.adresse} onChange={(e) => majBien({ adresse: e.target.value })} /></label>
              <label>Commune<input value={d.bien.commune} onChange={(e) => majBien({ commune: e.target.value })} /></label>
              <label>Cadastre<input value={d.bien.cadastre} placeholder="Section AB n° 123" onChange={(e) => majBien({ cadastre: e.target.value })} /></label>
              <label className="full">Désignation<textarea rows={3} value={d.bien.description} placeholder="ex : Une maison d'habitation comprenant…" onChange={(e) => majBien({ description: e.target.value })} /></label>
              <ChampNombre label={d.type === 'vente' ? 'Prix de vente' : 'Valeur'} value={d.bien.prix} onChange={(v) => majBien({ prix: v })} suffixe="€" step={1000} />
            </div>
            {d.type === 'vente' && d.bien.prix > 0 && (() => {
              const dep = trouverDepartement(departementDepuisCodePostal(`${d.bien.commune} ${d.bien.adresse}`) ?? '');
              const total = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: d.bien.prix, departement: dep?.code ?? '', tauxDepartemental: dep?.taux ?? 5, tauxPrimoAccedant: dep?.tauxPrimo }).total;
              return (
                <div className="callout info" style={{ marginTop: 16 }}>
                  <span>
                    Frais d'acquisition estimés (ancien, {dep ? `${dep.nom}, ${dep.taux.toLocaleString('fr-FR')} %` : 'taux de 5 %, indiquez le code postal dans la commune'}) :{' '}
                    <strong>{euros(total)}</strong>
                  </span>
                  <span className="spacer" />
                  <Link to={`/frais?prix=${d.bien.prix}${dep ? `&dep=${dep.code}` : ''}`}>Calcul détaillé</Link>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {onglet === 'parties' && (
        <>
          <div className="row" style={{ marginBottom: 16 }}>
            {ROLES[d.type].map((r) => (
              <button key={r} onClick={() => maj((x) => ({ ...x, parties: [...x.parties, nouvellePartie(r)] }))}><UserPlus size={16} />{r}</button>
            ))}
          </div>
          {d.parties.length === 0 ? (
            <div className="card"><Vide icon={Users} titre="Aucune partie" texte="Ajoutez les personnes concernées avec les boutons ci-dessus. Leurs informations rempliront automatiquement les actes." /></div>
          ) : (
            <div className="grid grid-2" style={{ alignItems: 'start' }}>
              {d.parties.map((p) => (
                <div className="card" key={p.id} style={{ marginTop: 0 }}>
                  <div className="row" style={{ marginBottom: 18, flexWrap: 'nowrap' }}>
                    <div className="avatar">{initiales(p.prenoms, p.nom)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{[p.civilite, p.prenoms, p.nom.toUpperCase()].filter(Boolean).join(' ') || 'Nouvelle personne'}</div>
                      <input value={p.role} onChange={(e) => majPartie(p.id, { role: e.target.value })} aria-label="Rôle"
                        style={{ border: 'none', padding: 0, minHeight: 0, color: 'var(--gold)', fontWeight: 600, fontSize: '0.8rem', background: 'none', boxShadow: 'none' }} />
                    </div>
                    <button className="ghost icone" onClick={() => maj((x) => ({ ...x, parties: x.parties.filter((y) => y.id !== p.id) }))} title="Retirer" aria-label="Retirer"><X size={17} /></button>
                  </div>
                  <div className="form">
                    <label>Civilité
                      <select value={p.civilite} onChange={(e) => majPartie(p.id, { civilite: e.target.value })}><option>M.</option><option>Mme</option></select>
                    </label>
                    <label>Nom<input value={p.nom} onChange={(e) => majPartie(p.id, { nom: e.target.value })} /></label>
                    <label>Prénoms<input value={p.prenoms} onChange={(e) => majPartie(p.id, { prenoms: e.target.value })} /></label>
                    <label>Né(e) le<input type="date" value={p.dateNaissance} onChange={(e) => majPartie(p.id, { dateNaissance: e.target.value })} /></label>
                    <label>À<input value={p.lieuNaissance} onChange={(e) => majPartie(p.id, { lieuNaissance: e.target.value })} /></label>
                    <label>Profession<input value={p.profession} onChange={(e) => majPartie(p.id, { profession: e.target.value })} /></label>
                    <label className="full">Adresse<input value={p.adresse} onChange={(e) => majPartie(p.id, { adresse: e.target.value })} /></label>
                    <label className="full">Situation matrimoniale<input value={p.situation} placeholder="ex : marié sous le régime de la communauté légale" onChange={(e) => majPartie(p.id, { situation: e.target.value })} /></label>
                    <label>E-mail<input type="email" value={p.email} onChange={(e) => majPartie(p.id, { email: e.target.value })} /></label>
                    <label>Téléphone<input type="tel" value={p.telephone} onChange={(e) => majPartie(p.id, { telephone: e.target.value })} /></label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {onglet === 'pieces' && (
        <div className="card">
          <CardHead
            icon={ClipboardList}
            titre="Pièces à réunir"
            sousTitre={recues === d.pieces.length ? 'Dossier complet' : `${d.pieces.length - recues} pièce(s) manquante(s)`}
            actions={<Link className="btn primary" to={`/actes?dossier=${d.id}&modele=lettre-pieces`}><FileText size={16} />Lettre de demande</Link>}
          />
          <div style={{ marginBottom: 12 }}><Progression valeur={recues} total={d.pieces.length} /></div>
          <div className="checklist">
            {d.pieces.map((p, i) => (
              <div className={`checklist-item ${p.recue ? 'fait' : ''}`} key={i}>
                <label className="check">
                  <input type="checkbox" checked={p.recue} onChange={(e) => maj((x) => ({ ...x, pieces: x.pieces.map((y, j) => (j === i ? { ...y, recue: e.target.checked } : y)) }))} />
                  <span>{p.libelle}</span>
                </label>
                {p.recue && <span className="badge ok">Reçue</span>}
                <button className="ghost icone" onClick={() => maj((x) => ({ ...x, pieces: x.pieces.filter((_, j) => j !== i) }))} title="Retirer" aria-label="Retirer"><X size={15} /></button>
              </div>
            ))}
          </div>
          <form className="row" style={{ marginTop: 14 }} onSubmit={(e) => {
            e.preventDefault();
            if (!nouvellePiece.trim()) return;
            maj((x) => ({ ...x, pieces: [...x.pieces, { libelle: nouvellePiece.trim(), recue: false }] }));
            setNouvellePiece('');
          }}>
            <input placeholder="Ajouter une pièce à la liste…" value={nouvellePiece} onChange={(e) => setNouvellePiece(e.target.value)} style={{ flex: '1 1 240px', maxWidth: 420 }} />
            <button type="submit"><Plus size={16} />Ajouter</button>
          </form>
        </div>
      )}

      {onglet === 'echeances' && <Echeances d={d} maj={maj} />}
    </>
  );
}

function Echeances({ d, maj }: { d: Dossier; maj: (f: (d: Dossier) => Dossier) => void }) {
  const [libelle, setLibelle] = useState('');
  const [date, setDate] = useState('');
  const [message, setMessage] = useState('');
  const triees = [...d.echeances].sort((a, b) => a.date.localeCompare(b.date));
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const typeDelais = d.type === 'vente' || d.type === 'succession' ? d.type : null;

  const ajouterDelais = (delais: DelaiCalcule[]) => {
    let ajoutes = 0;
    let majs = 0;
    maj((x) => {
      const echeances = [...x.echeances];
      for (const dl of delais) {
        const i = echeances.findIndex((e) => e.libelle === dl.libelle);
        if (i >= 0) {
          if (echeances[i].date !== dl.date) majs++;
          echeances[i] = { ...echeances[i], date: dl.date };
        } else {
          echeances.push({ id: uid(), libelle: dl.libelle, date: dl.date, faite: false });
          ajoutes++;
        }
      }
      return { ...x, echeances };
    });
    setMessage(ajoutes || majs ? `${ajoutes} échéance(s) ajoutée(s)${majs ? `, ${majs} mise(s) à jour` : ''}.` : 'Les échéances du dossier sont déjà à jour.');
    setTimeout(() => setMessage(''), 4000);
  };

  return (
    <div className="stack">
    {typeDelais && (
      <div className="card">
        <CardHead icon={Wand2} ton="gold" titre="Calculer les délais automatiquement"
          sousTitre={typeDelais === 'vente' ? 'Rétractation, prêt, préemption, signature' : 'Option successorale, déclaration de succession'} />
        <GenerateurDelais
          type={typeDelais}
          valeur={(() => {
            const zone = zoneDepuisDepartement(departementDepuisCodePostal(`${d.bien.commune} ${d.bien.adresse}`));
            const p = d.parametresDelais ?? {};
            return {
              vente: { ...ENTREES_VENTE_DEFAUT, zone, ...p.vente },
              succession: { ...ENTREES_SUCCESSION_DEFAUT, zone, ...p.succession },
            };
          })()}
          onChange={(v) => maj((x) => ({ ...x, parametresDelais: v }))}
          onAjouter={ajouterDelais}
          libelleAjouter="Ajouter aux échéances du dossier"
        />
        {message && <div className="callout info" style={{ marginTop: 14 }}><span>{message}</span></div>}
      </div>
    )}
    <div className="card">
      <CardHead icon={CalendarClock} ton="warn" titre="Échéances et délais" />
      <form className="row" style={{ marginBottom: 16 }} onSubmit={(e) => {
        e.preventDefault();
        if (!libelle.trim() || !date) return;
        maj((x) => ({ ...x, echeances: [...x.echeances, { id: uid(), libelle: libelle.trim(), date, faite: false }] }));
        setLibelle('');
      }}>
        <input placeholder="ex : Fin du délai de rétractation" value={libelle} onChange={(e) => setLibelle(e.target.value)} style={{ flex: '1 1 240px' }} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 'auto' }} aria-label="Date" />
        <button type="submit" className="primary"><CalendarPlus size={16} />Ajouter</button>
      </form>
      {!typeDelais && (
        <div className="callout" style={{ marginBottom: 16 }}>
          <Info size={16} />
          <span>Ajoutez les délais importants : ceux des 14 prochains jours apparaissent sur le tableau de bord.</span>
        </div>
      )}
      {triees.length === 0 ? (
        <Vide icon={CalendarClock} titre="Aucune échéance" texte="Les échéances des 14 prochains jours s'affichent sur le tableau de bord." />
      ) : (
        <div className="checklist">
          {triees.map((e) => (
            <div key={e.id} className={`checklist-item ${e.faite ? 'fait' : ''}`}>
              <label className="check">
                <input type="checkbox" checked={e.faite} onChange={(ev) => maj((x) => ({ ...x, echeances: x.echeances.map((y) => (y.id === e.id ? { ...y, faite: ev.target.checked } : y)) }))} />
                <span>{e.libelle}</span>
              </label>
              {!e.faite && e.date < aujourdhui && <span className="badge danger">En retard</span>}
              <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--muted)', fontSize: '0.88rem' }}>{new Date(e.date).toLocaleDateString('fr-FR')}</span>
              <button className="ghost icone" onClick={() => maj((x) => ({ ...x, echeances: x.echeances.filter((y) => y.id !== e.id) }))} title="Supprimer" aria-label="Supprimer"><X size={15} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
    </div>
  );
}
