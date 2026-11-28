import { arrondi } from './bareme';

/**
 * Prorata temporis d'une charge entre vendeur et acquéreur.
 * La taxe foncière est due par le propriétaire au 1er janvier (art. 1415 CGI) ; sa répartition
 * entre les parties est conventionnelle (clause de l'acte), le plus souvent au jour près.
 */

const jour = (iso: string) => {
  const [a, m, j] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, j) / 864e5;
};

export interface LigneProrata {
  id: string;
  libelle: string;
  montant: number;
  debut: string; // premier jour de la période couverte
  fin: string; // dernier jour de la période couverte
}

export interface ResultatProrata {
  joursPeriode: number;
  joursVendeur: number;
  joursAcquereur: number;
  partVendeur: number;
  partAcquereur: number;
  horsPeriode?: 'avant' | 'apres';
}

/**
 * @param jourSignatureAcquereur true : le jour de la signature est à la charge de l'acquéreur.
 */
export function prorata(l: Pick<LigneProrata, 'montant' | 'debut' | 'fin'>, dateVente: string, jourSignatureAcquereur: boolean): ResultatProrata {
  const d = jour(l.debut);
  const f = jour(l.fin);
  const v = jour(dateVente);
  const joursPeriode = f - d + 1;
  // Premier jour à la charge de l'acquéreur
  const premierAcq = jourSignatureAcquereur ? v : v + 1;
  if (premierAcq <= d) return { joursPeriode, joursVendeur: 0, joursAcquereur: joursPeriode, partVendeur: 0, partAcquereur: l.montant, horsPeriode: 'avant' };
  if (premierAcq > f) return { joursPeriode, joursVendeur: joursPeriode, joursAcquereur: 0, partVendeur: l.montant, partAcquereur: 0, horsPeriode: 'apres' };
  const joursAcquereur = f - premierAcq + 1;
  const partAcquereur = arrondi((l.montant * joursAcquereur) / joursPeriode);
  return {
    joursPeriode,
    joursVendeur: joursPeriode - joursAcquereur,
    joursAcquereur,
    partVendeur: arrondi(l.montant - partAcquereur),
    partAcquereur,
  };
}

/** Période civile de la taxe foncière pour l'année de la vente. */
export const anneeCivile = (dateVente: string) => {
  const a = dateVente.slice(0, 4);
  return { debut: `${a}-01-01`, fin: `${a}-12-31` };
};

/** Trimestre civil contenant la date (utile pour les charges de copropriété). */
export function trimestreCivil(dateVente: string) {
  const a = Number(dateVente.slice(0, 4));
  const m = Number(dateVente.slice(5, 7));
  const t = Math.floor((m - 1) / 3);
  const debut = `${a}-${String(t * 3 + 1).padStart(2, '0')}-01`;
  const finMois = t * 3 + 3;
  const dernier = new Date(Date.UTC(a, finMois, 0)).getUTCDate();
  return { debut, fin: `${a}-${String(finMois).padStart(2, '0')}-${dernier}` };
}
