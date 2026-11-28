import { arrondi } from './bareme';

/**
 * Plus-value immobilière des particuliers résidents (art. 150 U à 150 VH et 1609 nonies G du CGI).
 * Règles vérifiées sur service-public.gouv.fr (fiche F10864, vérifiée le 15 avril 2026) :
 * impôt sur le revenu 19 %, prélèvements sociaux 17,2 %, exonération après 22 ans (IR) et 30 ans (PS).
 */
export const TAUX_IR = 19;
export const TAUX_PS = 17.2;

export type ModeAcquisition = 'achat' | 'succession' | 'donation';

export interface ParamsPlusValue {
  dateAcquisition: string;
  dateCession: string;
  modeAcquisition: ModeAcquisition;
  prixCession: number;
  fraisCession: number; // diagnostics, commission d'agence à la charge du vendeur, mainlevée…
  prixAcquisition: number; // prix d'achat, ou valeur retenue pour les droits de succession / donation
  fraisAcquisitionReels: number; // frais de notaire, droits payés…
  forfaitFrais: boolean; // forfait de 7,5 % (achat uniquement)
  travauxReels: number;
  forfaitTravaux: boolean; // forfait de 15 % (détention de plus de 5 ans)
  amortissementsLMNP: number; // réintégrés pour les cessions depuis le 15 février 2025
  quotePart: number; // quote-part du vendeur dont on calcule l'impôt, en %
  residencePrincipale: boolean;
}

export const PARAMS_PV_DEFAUT: ParamsPlusValue = {
  dateAcquisition: '2012-06-15',
  dateCession: new Date().toISOString().slice(0, 10),
  modeAcquisition: 'achat',
  prixCession: 350000,
  fraisCession: 0,
  prixAcquisition: 200000,
  fraisAcquisitionReels: 0,
  forfaitFrais: true,
  travauxReels: 0,
  forfaitTravaux: true,
  amortissementsLMNP: 0,
  quotePart: 100,
  residencePrincipale: false,
};

/** Nombre d'années pleines (révolues) de détention. */
export function anneesDetention(acquisition: string, cession: string): number {
  if (!acquisition || !cession) return 0;
  const [a1, m1, j1] = acquisition.split('-').map(Number);
  const [a2, m2, j2] = cession.split('-').map(Number);
  let n = a2 - a1;
  if (m2 < m1 || (m2 === m1 && j2 < j1)) n--;
  return Math.max(0, n);
}

/** Abattement pour durée de détention, impôt sur le revenu (art. 150 VC I). */
export function abattementIR(annees: number): number {
  if (annees < 6) return 0;
  if (annees >= 22) return 100;
  return (annees - 5) * 6;
}

/** Abattement pour durée de détention, prélèvements sociaux. */
export function abattementPS(annees: number): number {
  if (annees < 6) return 0;
  if (annees >= 30) return 100;
  if (annees <= 21) return arrondi((annees - 5) * 1.65, 2);
  return arrondi(28 + (annees - 22) * 9, 2); // 26,40 % + 1,60 % la 22e année, puis 9 % par an
}

/** Taxe sur les plus-values immobilières élevées (art. 1609 nonies G), avec lissage. */
export function surtaxe(pvNette: number): number {
  const p = pvNette;
  if (p <= 50000) return 0;
  if (p <= 60000) return 0.02 * p - (60000 - p) / 20;
  if (p <= 100000) return 0.02 * p;
  if (p <= 110000) return 0.03 * p - (110000 - p) / 10;
  if (p <= 150000) return 0.03 * p;
  if (p <= 160000) return 0.04 * p - (160000 - p) * 0.15;
  if (p <= 200000) return 0.04 * p;
  if (p <= 210000) return 0.05 * p - (210000 - p) * 0.2;
  if (p <= 250000) return 0.05 * p;
  if (p <= 260000) return 0.06 * p - (260000 - p) * 0.25;
  return 0.06 * p;
}

export interface ResultatPlusValue {
  exoneration?: string;
  annees: number;
  prixCessionNet: number;
  fraisAcquisitionRetenus: number;
  fraisForfaitApplique: boolean;
  travauxRetenus: number;
  travauxForfaitApplique: boolean;
  prixAcquisitionMajore: number;
  plusValueBrute: number; // pour la totalité du bien
  plusValueBruteQuotePart: number;
  abattementIR: number;
  abattementPS: number;
  baseIR: number;
  basePS: number;
  impotRevenu: number;
  prelevementsSociaux: number;
  surtaxe: number;
  total: number;
  netVendeur: number; // part du prix revenant au vendeur, après impôt
}

export function calculerPlusValue(p: ParamsPlusValue): ResultatPlusValue {
  const annees = anneesDetention(p.dateAcquisition, p.dateCession);
  const qp = Math.min(100, Math.max(0, p.quotePart)) / 100;

  const prixCessionNet = Math.max(0, p.prixCession - p.fraisCession);

  // Frais d'acquisition : forfait de 7,5 % réservé aux acquisitions à titre onéreux
  const forfaitFraisPossible = p.modeAcquisition === 'achat';
  const forfaitFrais = p.prixAcquisition * 0.075;
  const fraisForfaitApplique = forfaitFraisPossible && p.forfaitFrais && forfaitFrais > p.fraisAcquisitionReels;
  const fraisAcquisitionRetenus = fraisForfaitApplique ? forfaitFrais : p.fraisAcquisitionReels;

  // Travaux : forfait de 15 % si le bien est détenu depuis plus de 5 ans
  const forfaitTravaux = p.prixAcquisition * 0.15;
  const travauxForfaitApplique = annees > 5 && p.forfaitTravaux && forfaitTravaux > p.travauxReels;
  const travauxRetenus = travauxForfaitApplique ? forfaitTravaux : p.travauxReels;

  const prixAcquisitionMajore = p.prixAcquisition + fraisAcquisitionRetenus + travauxRetenus - p.amortissementsLMNP;
  const plusValueBrute = prixCessionNet - prixAcquisitionMajore;
  const pvQp = plusValueBrute * qp;

  const aIR = abattementIR(annees);
  const aPS = abattementPS(annees);

  let exoneration: string | undefined;
  if (p.residencePrincipale) exoneration = 'Résidence principale du vendeur au jour de la cession (art. 150 U II 1° CGI)';
  else if (p.prixCession * qp <= 15000) exoneration = 'Prix de cession inférieur ou égal à 15 000 € (art. 150 U II 6° CGI)';
  else if (plusValueBrute <= 0) exoneration = 'Pas de plus-value : moins-value non imposable';
  else if (annees >= 30) exoneration = 'Détention de plus de 30 ans : exonération totale';

  const baseIR = exoneration ? 0 : Math.max(0, pvQp * (1 - aIR / 100));
  const basePS = exoneration ? 0 : Math.max(0, pvQp * (1 - aPS / 100));
  const impotRevenu = (baseIR * TAUX_IR) / 100;
  const prelevementsSociaux = (basePS * TAUX_PS) / 100;
  const sur = surtaxe(baseIR);
  const total = impotRevenu + prelevementsSociaux + sur;

  return {
    exoneration,
    annees,
    prixCessionNet: arrondi(prixCessionNet),
    fraisAcquisitionRetenus: arrondi(fraisAcquisitionRetenus),
    fraisForfaitApplique,
    travauxRetenus: arrondi(travauxRetenus),
    travauxForfaitApplique,
    prixAcquisitionMajore: arrondi(prixAcquisitionMajore),
    plusValueBrute: arrondi(plusValueBrute),
    plusValueBruteQuotePart: arrondi(pvQp),
    abattementIR: aIR,
    abattementPS: aPS,
    baseIR: arrondi(baseIR),
    basePS: arrondi(basePS),
    impotRevenu: arrondi(impotRevenu),
    prelevementsSociaux: arrondi(prelevementsSociaux),
    surtaxe: arrondi(sur),
    total: arrondi(total),
    netVendeur: arrondi(p.prixCession * qp - total),
  };
}
