import { appliquerBareme, arrondi, type LigneTranche, type Tranche } from './bareme';
import { majorationDOM, tauxTVA } from './fraisActes';

/**
 * Émoluments proportionnels du notaire pour une vente (art. A444-91 C. com.),
 * tarif en vigueur depuis le 1er janvier 2021 (arrêté du 28 février 2020). Montants HT.
 * ⚠️ À vérifier lors de chaque révision du tarif.
 */
export const BAREME_EMOLUMENTS_VENTE: Tranche[] = [
  { jusqua: 6500, taux: 3.87 },
  { jusqua: 17000, taux: 1.596 },
  { jusqua: 60000, taux: 1.064 },
  { jusqua: Infinity, taux: 0.799 },
];

export const TVA = 20;

/** Taux de la taxe communale additionnelle. */
export const TAUX_COMMUNAL = 1.2;
/** Frais d'assiette et de recouvrement, en % du droit départemental. */
export const FRAIS_ASSIETTE = 2.37;
/** Taux de la taxe de publicité foncière dans le neuf (VEFA soumise à TVA). */
export const TAUX_TPF_NEUF = 0.7;
/** Frais d'assiette sur la TPF dans le neuf (0,70 % × 1,0214 ≈ 0,715 %). */
export const FRAIS_ASSIETTE_NEUF = 2.14;

export type TypeBien = 'ancien' | 'neuf';

export interface ParamsAcquisition {
  prix: number;
  mobilier: number; // déduit de l'assiette des droits
  typeBien: TypeBien;
  departement: string; // code du département ('' = taux saisi manuellement)
  tauxDepartemental: number; // taux hors primo-accédant (voir departements.ts)
  tauxPrimoAccedant?: number; // taux de l'art. 1594 D CGI, appliqué aux primo-accédants
  primoAccedant: boolean; // primo-accédant achetant sa résidence principale
  remisePct: number; // remise facultative (0 à 20 %) sur les émoluments de la tranche > 100 000 €
  emolumentsFormalitesHT: number; // forfait estimatif (formalités + débours non proportionnels)
  debours: number; // cadastre, état hypothécaire, urbanisme, etc.
}

export const PARAMS_DEFAUT: ParamsAcquisition = {
  prix: 250000,
  mobilier: 0,
  typeBien: 'ancien',
  departement: '',
  tauxDepartemental: 5,
  primoAccedant: false,
  remisePct: 0,
  emolumentsFormalitesHT: 900,
  debours: 800,
};

export interface ResultatAcquisition {
  assiette: number;
  emolumentsDetail: LigneTranche[];
  emolumentsBrutHT: number;
  remise: number;
  emolumentsHT: number;
  plafondApplique: boolean;
  majorationDOM: number; // % (art. A444-53)
  montantMajoration: number;
  tauxTVA: number;
  emolumentsFormalitesHT: number;
  tvaSurEmoluments: number;
  emolumentsTTC: number;
  droits: {
    tauxDepartementalEffectif: number;
    departemental: number;
    communal: number;
    fraisAssiette: number;
    total: number;
    tauxGlobal: number;
  };
  csi: number;
  debours: number;
  total: number;
  pourcentagePrix: number;
}

export function calculerFraisAcquisition(p: ParamsAcquisition): ResultatAcquisition {
  const assiette = Math.max(0, p.prix - p.mobilier);

  // 1. Émoluments proportionnels
  const { total: brut, detail } = appliquerBareme(assiette, BAREME_EMOLUMENTS_VENTE);
  let remise = 0;
  if (p.remisePct > 0 && assiette > 100000) {
    const { total: jusqua100k } = appliquerBareme(100000, BAREME_EMOLUMENTS_VENTE);
    remise = ((brut - jusqua100k) * Math.min(p.remisePct, 20)) / 100;
  }
  let emolumentsHT = brut - remise;
  // Plafond : 10 % de la valeur du bien, avec un minimum de 90 € HT (art. A444-174 C. com.)
  const plafond = Math.max(90, assiette * 0.1);
  const plafondApplique = emolumentsHT > plafond;
  if (plafondApplique) emolumentsHT = plafond;
  const maj = majorationDOM(p.departement);
  const montantMajoration = (emolumentsHT * maj) / 100;
  emolumentsHT += montantMajoration;
  const tva = p.departement ? tauxTVA(p.departement) : TVA;

  const tvaSurEmoluments = ((emolumentsHT + p.emolumentsFormalitesHT) * tva) / 100;
  const emolumentsTTC = emolumentsHT + p.emolumentsFormalitesHT + tvaSurEmoluments;

  // 2. Droits de mutation (DMTO) ou taxe de publicité foncière (neuf)
  let departemental: number, communal: number, tauxDep: number;
  if (p.typeBien === 'neuf') {
    tauxDep = TAUX_TPF_NEUF;
    departemental = (assiette * TAUX_TPF_NEUF) / 100;
    communal = 0;
  } else {
    tauxDep = p.primoAccedant ? (p.tauxPrimoAccedant ?? Math.min(p.tauxDepartemental, 4.5)) : p.tauxDepartemental;
    departemental = (assiette * tauxDep) / 100;
    communal = (assiette * TAUX_COMMUNAL) / 100;
  }
  const fraisAssiette = (departemental * (p.typeBien === 'neuf' ? FRAIS_ASSIETTE_NEUF : FRAIS_ASSIETTE)) / 100;
  const totalDroits = departemental + communal + fraisAssiette;

  // 3. Contribution de sécurité immobilière : 0,10 %, minimum 15 €
  const csi = Math.max(15, (assiette * 0.1) / 100);

  const total = emolumentsTTC + totalDroits + csi + p.debours;

  return {
    assiette,
    emolumentsDetail: detail,
    emolumentsBrutHT: arrondi(brut),
    remise: arrondi(remise),
    emolumentsHT: arrondi(emolumentsHT),
    plafondApplique,
    majorationDOM: maj,
    montantMajoration: arrondi(montantMajoration),
    tauxTVA: tva,
    emolumentsFormalitesHT: p.emolumentsFormalitesHT,
    tvaSurEmoluments: arrondi(tvaSurEmoluments),
    emolumentsTTC: arrondi(emolumentsTTC),
    droits: {
      tauxDepartementalEffectif: tauxDep,
      departemental: arrondi(departemental),
      communal: arrondi(communal),
      fraisAssiette: arrondi(fraisAssiette),
      total: arrondi(totalDroits),
      tauxGlobal: assiette ? arrondi((totalDroits / assiette) * 100, 4) : 0,
    },
    csi: arrondi(csi),
    debours: p.debours,
    total: arrondi(total),
    pourcentagePrix: p.prix ? arrondi((total / p.prix) * 100, 2) : 0,
  };
}
