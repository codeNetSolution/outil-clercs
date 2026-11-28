import { useCallback, useEffect, useState } from 'react';
import { MODELES_DEFAUT, type ModeleActe } from './modeles';

export type TypeDossier = 'vente' | 'succession' | 'donation' | 'autre';
export type Statut = 'ouvert' | 'en_attente_pieces' | 'pret_signature' | 'signe' | 'clos';

export const STATUTS: Record<Statut, string> = {
  ouvert: 'Ouvert',
  en_attente_pieces: 'En attente de pièces',
  pret_signature: 'Prêt pour signature',
  signe: 'Signé',
  clos: 'Clos',
};

export const TYPES_DOSSIER: Record<TypeDossier, string> = {
  vente: 'Vente immobilière',
  succession: 'Succession',
  donation: 'Donation',
  autre: 'Autre',
};

export interface Partie {
  id: string;
  role: string; // vendeur, acquéreur, défunt, héritier, donateur, donataire…
  civilite: string;
  nom: string;
  prenoms: string;
  dateNaissance: string;
  lieuNaissance: string;
  adresse: string;
  profession: string;
  situation: string; // situation matrimoniale
  email: string;
  telephone: string;
}

export interface Piece {
  libelle: string;
  recue: boolean;
}

export interface Echeance {
  id: string;
  libelle: string;
  date: string;
  faite: boolean;
}

export interface Dossier {
  id: string;
  reference: string;
  intitule: string;
  type: TypeDossier;
  statut: Statut;
  creeLe: string;
  parties: Partie[];
  bien: { adresse: string; commune: string; cadastre: string; description: string; prix: number };
  pieces: Piece[];
  echeances: Echeance[];
  notes: string;
  /** Dates saisies dans le générateur de délais (facultatif). */
  parametresDelais?: import('../components/GenerateurDelais').ParametresDelais;
}

export const PIECES_PAR_TYPE: Record<TypeDossier, string[]> = {
  vente: [
    "Pièces d'identité des parties",
    'Titre de propriété du vendeur',
    'Diagnostics techniques (DDT)',
    "État des risques (ERP)",
    'Certificat de mesurage (loi Carrez) si copropriété',
    'Règlement de copropriété, PV des 3 dernières AG',
    'Pré-état daté / état daté',
    "Dernier avis de taxe foncière",
    "Offre de prêt de l'acquéreur",
    "Renonciation au droit de préemption (DIA)",
    "Certificat d'urbanisme / note de renseignements",
    'État hypothécaire',
  ],
  succession: [
    'Acte de décès',
    'Livret de famille du défunt',
    'Contrat de mariage / convention de PACS',
    'Pièces d\'identité des héritiers',
    'Testament / donation entre époux (FCDDV)',
    'Relevés bancaires au jour du décès',
    'Titres de propriété des biens immobiliers',
    'Contrats d\'assurance-vie',
    'Avis d\'imposition du défunt',
    'Liste des dettes (factures, prêts, frais funéraires)',
  ],
  donation: [
    "Pièces d'identité donateur et donataire(s)",
    'Livret de famille',
    'Contrat de mariage / PACS',
    'Titre de propriété du bien donné',
    'Évaluation du bien',
    'Justificatif des donations antérieures (15 ans)',
    'Diagnostics (si immeuble)',
  ],
  autre: ["Pièces d'identité"],
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function nouvellePartie(role = ''): Partie {
  return {
    id: uid(),
    role,
    civilite: 'M.',
    nom: '',
    prenoms: '',
    dateNaissance: '',
    lieuNaissance: '',
    adresse: '',
    profession: '',
    situation: '',
    email: '',
    telephone: '',
  };
}

export function nouveauDossier(type: TypeDossier, numero: number): Dossier {
  const annee = new Date().getFullYear();
  return {
    id: uid(),
    reference: `${annee}-${String(numero).padStart(4, '0')}`,
    intitule: '',
    type,
    statut: 'ouvert',
    creeLe: new Date().toISOString(),
    parties: [],
    bien: { adresse: '', commune: '', cadastre: '', description: '', prix: 0 },
    pieces: PIECES_PAR_TYPE[type].map((libelle) => ({ libelle, recue: false })),
    echeances: [],
    notes: '',
  };
}

/** État persistant en localStorage, partagé entre composants via un évènement. */
function usePersistant<T>(cle: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const lire = useCallback((): T => {
    try {
      const brut = localStorage.getItem(cle);
      return brut ? (JSON.parse(brut) as T) : initial;
    } catch {
      return initial;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  const [valeur, setValeur] = useState<T>(lire);

  useEffect(() => {
    const maj = (e: Event) => {
      if ((e as CustomEvent).detail === cle) setValeur(lire());
    };
    window.addEventListener('notariat-store', maj);
    return () => window.removeEventListener('notariat-store', maj);
  }, [cle, lire]);

  const ecrire = useCallback(
    (v: T | ((prev: T) => T)) => {
      const suivant = typeof v === 'function' ? (v as (p: T) => T)(lire()) : v;
      try {
        localStorage.setItem(cle, JSON.stringify(suivant));
      } catch {
        alert("Impossible d'enregistrer les données (stockage du navigateur indisponible ou plein).");
      }
      setValeur(suivant);
      window.dispatchEvent(new CustomEvent('notariat-store', { detail: cle }));
    },
    [cle, lire],
  );

  return [valeur, ecrire];
}

export const useDossiers = () => usePersistant<Dossier[]>('notariat.dossiers', []);
export const useModeles = () => usePersistant<ModeleActe[]>('notariat.modeles', MODELES_DEFAUT);
export const useEtude = () =>
  usePersistant('notariat.etude', {
    nomNotaire: '',
    etude: '',
    adresse: '',
    ville: '',
    telephone: '',
  });

export type Etude = ReturnType<typeof useEtude>[0];

export function exporterDonnees() {
  const data = {
    version: 1,
    exporteLe: new Date().toISOString(),
    dossiers: JSON.parse(localStorage.getItem('notariat.dossiers') || '[]'),
    modeles: JSON.parse(localStorage.getItem('notariat.modeles') || 'null'),
    etude: JSON.parse(localStorage.getItem('notariat.etude') || 'null'),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sauvegarde-notariat-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function importerDonnees(fichier: File) {
  const data = JSON.parse(await fichier.text());
  if (!Array.isArray(data.dossiers)) throw new Error('Fichier de sauvegarde invalide');
  localStorage.setItem('notariat.dossiers', JSON.stringify(data.dossiers));
  if (data.modeles) localStorage.setItem('notariat.modeles', JSON.stringify(data.modeles));
  if (data.etude) localStorage.setItem('notariat.etude', JSON.stringify(data.etude));
  for (const cle of ['notariat.dossiers', 'notariat.modeles', 'notariat.etude'])
    window.dispatchEvent(new CustomEvent('notariat-store', { detail: cle }));
}
