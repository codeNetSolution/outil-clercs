import { useState } from 'react';
import { Check, Copy, Mail, MessageSquareText, ShieldAlert } from 'lucide-react';
import { CardHead, PageHeader } from '../components/ui';
import { CONTACT_EMAIL, VERSION } from '../config';

const TYPES = {
  erreur: 'Erreur de calcul ou de barème',
  modele: 'Problème dans un modèle d\'acte ou de courrier',
  idee: 'Idée / fonction qui me manque',
  bug: 'Quelque chose ne fonctionne pas',
  autre: 'Autre',
};

const PAGES = ['Tableau de bord', 'Dossiers', "Frais d'acquisition", 'Succession / donation', 'Actes & courriers', 'Paramètres', 'Autre'];

export default function Retour() {
  const [type, setType] = useState<keyof typeof TYPES>('erreur');
  const [page, setPage] = useState(PAGES[2]);
  const [description, setDescription] = useState('');
  const [attendu, setAttendu] = useState('');
  const [metier, setMetier] = useState('');
  const [copie, setCopie] = useState(false);

  const sujet = `[Assistant Notariat] ${TYPES[type]} – ${page}`;
  const message = [
    `Type : ${TYPES[type]}`,
    `Page : ${page}`,
    ...(metier ? [`Je suis : ${metier}`] : []),
    '',
    'Description :',
    description || '(à compléter)',
    ...(attendu ? ['', 'Résultat attendu / source :', attendu] : []),
    '',
    `Version : ${VERSION}`,
    `Navigateur : ${navigator.userAgent}`,
  ].join('\n');

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(`${sujet}\n\n${message}`);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      alert('Copie impossible : sélectionnez le texte de l\'aperçu et copiez-le manuellement.');
    }
  };

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(message)}`;

  return (
    <>
      <PageHeader eyebrow="Aide" titre="Signaler une erreur ou suggérer une idée" description="Vos retours servent à corriger et à améliorer l'outil pour tous les clercs. Merci !" />

      <div className="split">
        <div className="card">
          <CardHead icon={MessageSquareText} titre="Votre retour" />
          <div className="form" style={{ gridTemplateColumns: '1fr' }}>
            <label>Type de retour
              <select value={type} onChange={(e) => setType(e.target.value as keyof typeof TYPES)}>
                {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Page concernée
              <select value={page} onChange={(e) => setPage(e.target.value)}>
                {PAGES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>Votre métier (facultatif)
              <input value={metier} onChange={(e) => setMetier(e.target.value)} placeholder="ex : clerc, notaire, formaliste, étudiant…" />
            </label>
            <label>Que s'est-il passé ? / Quelle est votre idée ?
              <textarea rows={6} value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="ex : pour une vente à 180 000 € dans l'ancien en Gironde, l'outil affiche … alors que …" />
            </label>
            {(type === 'erreur' || type === 'modele') && (
              <label>Résultat attendu ou texte de référence (facultatif)
                <textarea rows={3} value={attendu} onChange={(e) => setAttendu(e.target.value)}
                  placeholder="ex : montant donné par votre logiciel, article de loi, formule de l'étude…" />
              </label>
            )}
          </div>
          <div className="callout warn" style={{ marginTop: 16 }}>
            <ShieldAlert size={16} />
            <span>N'indiquez <strong>aucune information sur vos clients</strong> (noms, adresses, montants réels identifiables) : utilisez des exemples fictifs.</span>
          </div>
        </div>

        <div className="stack sticky">
          <div className="row">
            <h2>Aperçu du message</h2>
            <div className="spacer" />
            <button className={CONTACT_EMAIL ? '' : 'primary'} onClick={copier}>{copie ? <><Check size={16} />Copié</> : <><Copy size={16} />Copier</>}</button>
            {CONTACT_EMAIL && <a className="btn primary" href={mailto}><Mail size={16} />Envoyer par e-mail</a>}
          </div>
          <div className="card" style={{ whiteSpace: 'pre-wrap', fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 }}>{`Objet : ${sujet}\n\n${message}`}</div>
          <p className="note" style={{ marginTop: 0 }}>
            {CONTACT_EMAIL
              ? `Le bouton ouvre votre messagerie avec le message pré-rempli, adressé à ${CONTACT_EMAIL}. Rien n'est envoyé sans votre action.`
              : "Copiez ce message et transmettez-le à la personne qui vous a recommandé l'outil."}
          </p>
        </div>
      </div>
    </>
  );
}
