import { appliquerBareme, arrondi, type LigneTranche, type Tranche } from './bareme';

/** Barèmes de l'article 777 du CGI et abattements des articles 779 et 790 B à 790 F. */
const BAREME_LIGNE_DIRECTE: Tranche[] = [
  { jusqua: 8072, taux: 5 },
  { jusqua: 12109, taux: 10 },
  { jusqua: 15932, taux: 15 },
  { jusqua: 552324, taux: 20 },
  { jusqua: 902838, taux: 30 },
  { jusqua: 1805677, taux: 40 },
  { jusqua: Infinity, taux: 45 },
];

const BAREME_EPOUX: Tranche[] = [
  { jusqua: 8072, taux: 5 },
  { jusqua: 15932, taux: 10 },
  { jusqua: 31865, taux: 15 },
  { jusqua: 552324, taux: 20 },
  { jusqua: 902838, taux: 30 },
  { jusqua: 1805677, taux: 40 },
  { jusqua: Infinity, taux: 45 },
];

const BAREME_FRERES_SOEURS: Tranche[] = [
  { jusqua: 24430, taux: 35 },
  { jusqua: Infinity, taux: 45 },
];

const taux = (t: number): Tranche[] => [{ jusqua: Infinity, taux: t }];

export type Operation = 'succession' | 'donation';

export type Lien =
  | 'enfant'
  | 'petitEnfant'
  | 'arrierePetitEnfant'
  | 'conjoint'
  | 'frereSoeur'
  | 'neveuNiece'
  | 'parent4eDegre'
  | 'tiers';

export const LIENS: { value: Lien; label: string }[] = [
  { value: 'enfant', label: 'Enfant / parent (ligne directe)' },
  { value: 'petitEnfant', label: 'Petit-enfant' },
  { value: 'arrierePetitEnfant', label: 'Arrière-petit-enfant' },
  { value: 'conjoint', label: 'Conjoint marié / partenaire de PACS' },
  { value: 'frereSoeur', label: 'Frère / sœur' },
  { value: 'neveuNiece', label: 'Neveu / nièce' },
  { value: 'parent4eDegre', label: "Autre parent jusqu'au 4e degré" },
  { value: 'tiers', label: 'Parent au-delà du 4e degré / non-parent' },
];

export const ABATTEMENT_HANDICAP = 159325;
const ABATTEMENT_SUCCESSION_DEFAUT = 1594; // art. 788 IV CGI

interface Regle {
  abattement: number;
  bareme: Tranche[];
  exonere?: boolean;
}

export function regleFiscale(op: Operation, lien: Lien): Regle {
  switch (lien) {
    case 'enfant':
      return { abattement: 100000, bareme: BAREME_LIGNE_DIRECTE };
    case 'petitEnfant':
      // En succession : abattement de 1 594 € sauf représentation (cas non géré ici)
      return { abattement: op === 'donation' ? 31865 : ABATTEMENT_SUCCESSION_DEFAUT, bareme: BAREME_LIGNE_DIRECTE };
    case 'arrierePetitEnfant':
      return { abattement: op === 'donation' ? 5310 : ABATTEMENT_SUCCESSION_DEFAUT, bareme: BAREME_LIGNE_DIRECTE };
    case 'conjoint':
      return op === 'succession'
        ? { abattement: 0, bareme: BAREME_EPOUX, exonere: true }
        : { abattement: 80724, bareme: BAREME_EPOUX };
    case 'frereSoeur':
      return { abattement: 15932, bareme: BAREME_FRERES_SOEURS };
    case 'neveuNiece':
      return { abattement: 7967, bareme: taux(55) };
    case 'parent4eDegre':
      return { abattement: op === 'succession' ? ABATTEMENT_SUCCESSION_DEFAUT : 0, bareme: taux(55) };
    case 'tiers':
      return { abattement: op === 'succession' ? ABATTEMENT_SUCCESSION_DEFAUT : 0, bareme: taux(60) };
  }
}

export interface ParamsDroits {
  operation: Operation;
  lien: Lien;
  montant: number; // part nette taxable reçue
  handicap: boolean;
  donationsAnterieures: number; // montant des donations du même donateur depuis moins de 15 ans (rappel fiscal)
  donFamilialArgent: boolean; // art. 790 G : 31 865 € (donateur < 80 ans, bénéficiaire majeur)
  /** Part de l'abattement attribuée en cas de représentation (art. 779 I CGI : l'abattement se divise entre les représentants). */
  fractionAbattement?: number;
  /** Frère ou sœur remplissant les conditions de l'art. 796-0 ter CGI (exonération totale en succession). */
  exonerationFratrie?: boolean;
}

export interface ResultatDroits {
  exonere: boolean;
  abattementTotal: number;
  abattementDejaUtilise: number;
  abattementDisponible: number;
  baseTaxable: number;
  detail: LigneTranche[];
  droits: number;
  tauxMoyen: number;
  net: number;
}

export function calculerDroits(p: ParamsDroits): ResultatDroits {
  const r = regleFiscale(p.operation, p.lien);
  let montant = p.montant;
  if (p.operation === 'donation' && p.donFamilialArgent) montant = Math.max(0, montant - 31865);

  if (r.exonere || (p.operation === 'succession' && p.lien === 'frereSoeur' && p.exonerationFratrie)) {
    return {
      exonere: true,
      abattementTotal: 0,
      abattementDejaUtilise: 0,
      abattementDisponible: 0,
      baseTaxable: 0,
      detail: [],
      droits: 0,
      tauxMoyen: 0,
      net: p.montant,
    };
  }

  const abattementTotal = r.abattement * (p.fractionAbattement ?? 1) + (p.handicap ? ABATTEMENT_HANDICAP : 0);
  const anterieures = Math.max(0, p.donationsAnterieures);
  const abattementDejaUtilise = Math.min(abattementTotal, anterieures);
  const abattementDisponible = abattementTotal - abattementDejaUtilise;
  const baseAnterieure = Math.max(0, anterieures - abattementTotal);
  const baseTaxable = Math.max(0, montant - abattementDisponible);

  // Rappel fiscal : les donations antérieures ont déjà « consommé » les tranches basses.
  const totalCumule = appliquerBareme(baseAnterieure + baseTaxable, r.bareme);
  const dejaTaxe = appliquerBareme(baseAnterieure, r.bareme).total;
  const droits = totalCumule.total - dejaTaxe;

  const detail = totalCumule.detail
    .map((l) => {
      const de = Math.max(l.de, baseAnterieure);
      const a = Math.min(l.de + l.base, baseAnterieure + baseTaxable);
      const base = Math.max(0, a - de);
      return { ...l, de, base, montant: (base * l.taux) / 100 };
    })
    .filter((l) => l.base > 0);

  const droitsArr = arrondi(droits, 0); // arrondi à l'euro le plus proche
  return {
    exonere: false,
    abattementTotal,
    abattementDejaUtilise,
    abattementDisponible,
    baseTaxable,
    detail,
    droits: droitsArr,
    tauxMoyen: p.montant ? arrondi((droitsArr / p.montant) * 100, 2) : 0,
    net: p.montant - droitsArr,
  };
}

/** Barème fiscal de l'usufruit (art. 669 CGI). Renvoie la part de l'usufruit en %. */
export function tauxUsufruit(age: number): number {
  if (age < 21) return 90;
  if (age >= 91) return 10;
  return 90 - Math.floor((age - 11) / 10) * 10;
}

export function demembrement(valeurPleinePropriete: number, ageUsufruitier: number) {
  const u = tauxUsufruit(ageUsufruitier);
  return {
    tauxUsufruit: u,
    tauxNuePropriete: 100 - u,
    usufruit: arrondi((valeurPleinePropriete * u) / 100),
    nuePropriete: arrondi((valeurPleinePropriete * (100 - u)) / 100),
  };
}

/* ───────────── Assurance-vie (art. 990 I et 757 B du CGI) ───────────── */
// Source : impots.gouv.fr et BOFiP (BOI-TCAS-AUT-60).
export const ABATTEMENT_990I = 152500;
export const SEUIL_990I = 700000;
export const ABATTEMENT_757B = 30500;

export interface EntreeAssuranceVie {
  lien: Lien;
  exonerationFratrie?: boolean;
  capitalAvant70: number; // sommes reçues au titre des primes versées avant 70 ans
  primesApres70: number; // primes versées après 70 ans (les intérêts sont exonérés)
}

export interface ResultatAssuranceVie {
  exonere: boolean;
  baseTaxable990I: number;
  prelevement990I: number;
  abattement757B: number;
  primesTaxables757B: number; // à ajouter à la part successorale taxable du bénéficiaire
}

/** Bénéficiaires exonérés : conjoint, partenaire de PACS (art. 796-0 bis), frère ou sœur remplissant les conditions (art. 796-0 ter). */
const avExonere = (e: EntreeAssuranceVie) => e.lien === 'conjoint' || (e.lien === 'frereSoeur' && !!e.exonerationFratrie);

export function calculerAssuranceVie(entrees: EntreeAssuranceVie[]): ResultatAssuranceVie[] {
  // L'abattement global de 30 500 € (757 B) se répartit entre les bénéficiaires non exonérés, au prorata des primes.
  const totalPrimesTaxables = entrees.reduce((s, e) => s + (avExonere(e) ? 0 : e.primesApres70), 0);
  return entrees.map((e) => {
    if (avExonere(e)) return { exonere: true, baseTaxable990I: 0, prelevement990I: 0, abattement757B: 0, primesTaxables757B: 0 };
    const base = Math.max(0, e.capitalAvant70 - ABATTEMENT_990I);
    const prelevement = Math.min(base, SEUIL_990I) * 0.2 + Math.max(0, base - SEUIL_990I) * 0.3125;
    const abattement757B = totalPrimesTaxables > 0 ? (ABATTEMENT_757B * e.primesApres70) / totalPrimesTaxables : 0;
    return {
      exonere: false,
      baseTaxable990I: arrondi(base),
      prelevement990I: arrondi(prelevement, 0),
      abattement757B: arrondi(abattement757B),
      primesTaxables757B: arrondi(Math.max(0, e.primesApres70 - abattement757B)),
    };
  });
}
