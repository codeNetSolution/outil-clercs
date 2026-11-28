import { appliquerBareme, arrondi, type LigneTranche, type Tranche } from './bareme';

/**
 * Émoluments et taxes des actes courants autres que la vente.
 * Barèmes : Code de commerce, art. A444-53 et suivants (tarifs de l'arrêté du 28 février 2020,
 * prolongés jusqu'au 29 février 2028 par l'arrêté du 25 février 2026), versions Légifrance au 28/11/2026.
 * Taxes : CGI, art. 881 H, 881 J, 881 K et 881 M (contribution de sécurité immobilière).
 */

const tranches = (seuils: number[], taux: number[]): Tranche[] => taux.map((t, i) => ({ jusqua: seuils[i] ?? Infinity, taux: t }));

/** Prêt, obligation, ouverture de crédit (art. A444-143), sur le capital emprunté. */
export const BAREME_PRET = tranches([6500, 17000, 60000], [1.29, 0.532, 0.355, 0.266]);
/** Donation acceptée (art. A444-67, 1°), sur la valeur en pleine propriété. */
export const BAREME_DONATION = tranches([6500, 17000, 60000], [4.837, 1.995, 1.33, 0.998]);
/** Donation portant uniquement sur des sommes d'argent, créances ou titres cotés (art. A444-67, 4°). */
export const BAREME_DONATION_REDUIT = tranches([6500, 17000, 60000], [2.322, 0.958, 0.639, 0.479]);
/** Déclaration de succession (art. A444-63), sur l'actif brut. */
export const BAREME_DECLARATION = tranches([6500, 17000, 30000], [1.548, 0.851, 0.58, 0.426]);
/** Attestation notariée après décès (art. A444-59). */
export const BAREME_ATTESTATION = tranches([6500, 17000, 30000], [1.935, 1.064, 0.726, 0.532]);
/** Acte de notoriété après décès (art. A444-66), émolument fixe HT. */
export const EMOLUMENT_NOTORIETE = 56.6;

/** Mainlevée d'hypothèque (art. A444-141) : émolument fixe selon l'assiette. */
export const emolumentMainlevee = (assiette: number) => (assiette <= 77090 ? 78 : 150);

/** Majoration des émoluments outre-mer (art. A444-53). */
export const MAJORATION_DOM: Record<string, number> = { '971': 23, '972': 24, '973': 20, '974': 36, '976': 36 };

/** Taux de TVA applicable aux émoluments : 8,5 % en Guadeloupe, Martinique et à La Réunion ; non applicable en Guyane et à Mayotte. */
export function tauxTVA(departement?: string): number {
  if (departement === '971' || departement === '972' || departement === '974') return 8.5;
  if (departement === '973' || departement === '976') return 0;
  return 20;
}

export const majorationDOM = (departement?: string) => (departement ? MAJORATION_DOM[departement] ?? 0 : 0);

/** Contribution de sécurité immobilière. */
export const csiInscription = (montant: number) => Math.max(8, montant * 0.0005); // art. 881 H et 881 M
export const csiRadiation = (montant: number) => Math.max(15, montant * 0.001); // art. 881 J et 881 M
export const csiPublication = (montant: number) => Math.max(15, montant * 0.001); // art. 881 K et 881 M

/** Taxe de publicité foncière sur une inscription d'hypothèque conventionnelle : 0,70 % + 2,14 % de frais d'assiette. */
export const TAUX_TPF_HYPOTHEQUE = 0.7;
export const FRAIS_ASSIETTE_TPF = 2.14;

export interface LigneFrais {
  libelle: string;
  detail?: string;
  montant: number;
  groupe: 'emoluments' | 'taxes' | 'debours';
}

export interface ResultatFrais {
  lignes: LigneFrais[];
  bareme?: LigneTranche[];
  emolumentsHT: number;
  tva: number;
  taxes: number;
  debours: number;
  total: number;
}

function finaliser(lignes: LigneFrais[], emolumentsHT: number, departement: string | undefined, bareme?: LigneTranche[]): ResultatFrais {
  const t = tauxTVA(departement);
  const tva = (emolumentsHT * t) / 100;
  const all: LigneFrais[] = [...lignes, { libelle: 'TVA sur les émoluments', detail: `${t.toLocaleString('fr-FR')} %`, montant: arrondi(tva), groupe: 'emoluments' }];
  const taxes = all.filter((l) => l.groupe === 'taxes').reduce((s, l) => s + l.montant, 0);
  const debours = all.filter((l) => l.groupe === 'debours').reduce((s, l) => s + l.montant, 0);
  return {
    lignes: all,
    bareme,
    emolumentsHT: arrondi(emolumentsHT),
    tva: arrondi(tva),
    taxes: arrondi(taxes),
    debours: arrondi(debours),
    total: arrondi(emolumentsHT + tva + taxes + debours),
  };
}

function emoluments(base: number, bareme: Tranche[], departement?: string) {
  const { total, detail } = appliquerBareme(base, bareme);
  const maj = majorationDOM(departement);
  return { brut: total, majore: total * (1 + maj / 100), maj, detail };
}

/* ───────────── Prêt ───────────── */
export type Garantie = 'hypotheque' | 'preteurDeniers';

export interface ParamsPret {
  capital: number;
  garantie: Garantie;
  accessoiresPct: number; // majoration pour accessoires (intérêts, frais), souvent 20 %
  formalitesHT: number;
  debours: number;
  departement?: string;
}

export function fraisPret(p: ParamsPret): ResultatFrais {
  const e = emoluments(p.capital, BAREME_PRET, p.departement);
  const garanti = p.capital * (1 + p.accessoiresPct / 100);
  const lignes: LigneFrais[] = [
    { libelle: "Émoluments de l'acte de prêt", detail: 'art. A444-143, sur le capital', montant: arrondi(e.brut), groupe: 'emoluments' },
  ];
  if (e.maj) lignes.push({ libelle: 'Majoration outre-mer', detail: `${e.maj} %`, montant: arrondi(e.majore - e.brut), groupe: 'emoluments' });
  lignes.push({ libelle: 'Émoluments de formalités', detail: 'indicatif', montant: p.formalitesHT, groupe: 'emoluments' });
  if (p.garantie === 'hypotheque') {
    const tpf = (garanti * TAUX_TPF_HYPOTHEQUE) / 100;
    lignes.push({ libelle: 'Taxe de publicité foncière', detail: '0,70 % du montant garanti', montant: arrondi(tpf), groupe: 'taxes' });
    lignes.push({ libelle: "Frais d'assiette", detail: '2,14 % de la taxe', montant: arrondi((tpf * FRAIS_ASSIETTE_TPF) / 100), groupe: 'taxes' });
  }
  lignes.push({ libelle: 'Contribution de sécurité immobilière', detail: '0,05 % du montant garanti (min. 8 €)', montant: arrondi(csiInscription(garanti)), groupe: 'taxes' });
  lignes.push({ libelle: 'Débours', detail: 'indicatif', montant: p.debours, groupe: 'debours' });
  return finaliser(lignes, e.majore + p.formalitesHT, p.departement, e.detail);
}

/* ───────────── Mainlevée ───────────── */
export interface ParamsMainlevee {
  montantInscrit: number; // sommes faisant l'objet de la radiation
  formalitesHT: number;
  debours: number;
  departement?: string;
}

export function fraisMainlevee(p: ParamsMainlevee): ResultatFrais {
  const brut = emolumentMainlevee(p.montantInscrit);
  const maj = majorationDOM(p.departement);
  const lignes: LigneFrais[] = [
    { libelle: "Émolument de l'acte de mainlevée", detail: `art. A444-141, forfait ${p.montantInscrit <= 77090 ? "jusqu'à" : 'au-delà de'} 77 090 €`, montant: brut, groupe: 'emoluments' },
  ];
  if (maj) lignes.push({ libelle: 'Majoration outre-mer', detail: `${maj} %`, montant: arrondi((brut * maj) / 100), groupe: 'emoluments' });
  lignes.push({ libelle: 'Émoluments de formalités', detail: 'indicatif', montant: p.formalitesHT, groupe: 'emoluments' });
  lignes.push({ libelle: 'Contribution de sécurité immobilière', detail: '0,10 % des sommes radiées (min. 15 €)', montant: arrondi(csiRadiation(p.montantInscrit)), groupe: 'taxes' });
  lignes.push({ libelle: 'Débours', detail: 'indicatif', montant: p.debours, groupe: 'debours' });
  return finaliser(lignes, brut * (1 + maj / 100) + p.formalitesHT, p.departement);
}

/* ───────────── Donation ───────────── */
export interface ParamsFraisDonation {
  valeur: number; // valeur en pleine propriété des biens donnés
  argentSeulement: boolean; // sommes d'argent, créances, titres cotés
  valeurImmeubles: number; // part immobilière (publication au service de la publicité foncière)
  tauxTPF: number; // taxe de publicité foncière sur les immeubles donnés (taux à vérifier)
  formalitesHT: number;
  debours: number;
  departement?: string;
}

export function fraisDonation(p: ParamsFraisDonation): ResultatFrais {
  const e = emoluments(p.valeur, p.argentSeulement ? BAREME_DONATION_REDUIT : BAREME_DONATION, p.departement);
  const lignes: LigneFrais[] = [
    { libelle: "Émoluments de l'acte de donation", detail: p.argentSeulement ? 'art. A444-67, 4° (barème réduit)' : 'art. A444-67, 1°', montant: arrondi(e.brut), groupe: 'emoluments' },
  ];
  if (e.maj) lignes.push({ libelle: 'Majoration outre-mer', detail: `${e.maj} %`, montant: arrondi(e.majore - e.brut), groupe: 'emoluments' });
  lignes.push({ libelle: 'Émoluments de formalités', detail: 'indicatif', montant: p.formalitesHT, groupe: 'emoluments' });
  if (!p.argentSeulement && p.valeurImmeubles > 0) {
    lignes.push({ libelle: 'Taxe de publicité foncière', detail: `${p.tauxTPF.toLocaleString('fr-FR')} % des immeubles (taux à vérifier)`, montant: arrondi((p.valeurImmeubles * p.tauxTPF) / 100), groupe: 'taxes' });
    lignes.push({ libelle: 'Contribution de sécurité immobilière', detail: '0,10 % des immeubles (min. 15 €)', montant: arrondi(csiPublication(p.valeurImmeubles)), groupe: 'taxes' });
  }
  lignes.push({ libelle: 'Débours', detail: 'indicatif', montant: p.debours, groupe: 'debours' });
  return finaliser(lignes, e.majore + p.formalitesHT, p.departement, e.detail);
}

/* ───────────── Règlement de succession ───────────── */
export interface ParamsFraisSuccession {
  actifBrut: number;
  valeurImmeubles: number;
  notoriete: boolean;
  formalitesHT: number;
  debours: number; // dont taxes de publication de l'attestation, à vérifier
  departement?: string;
}

export function fraisSuccession(p: ParamsFraisSuccession): ResultatFrais {
  const maj = majorationDOM(p.departement);
  const decl = appliquerBareme(p.actifBrut, BAREME_DECLARATION).total;
  const att = p.valeurImmeubles > 0 ? appliquerBareme(p.valeurImmeubles, BAREME_ATTESTATION).total : 0;
  const noto = p.notoriete ? EMOLUMENT_NOTORIETE : 0;
  const brut = decl + att + noto;
  const lignes: LigneFrais[] = [];
  if (noto) lignes.push({ libelle: 'Acte de notoriété', detail: 'art. A444-66, forfait', montant: noto, groupe: 'emoluments' });
  lignes.push({ libelle: 'Déclaration de succession', detail: "art. A444-63, sur l'actif brut", montant: arrondi(decl), groupe: 'emoluments' });
  if (att) lignes.push({ libelle: 'Attestation immobilière après décès', detail: 'art. A444-59, sur la valeur des immeubles', montant: arrondi(att), groupe: 'emoluments' });
  if (maj) lignes.push({ libelle: 'Majoration outre-mer', detail: `${maj} %`, montant: arrondi((brut * maj) / 100), groupe: 'emoluments' });
  lignes.push({ libelle: 'Émoluments de formalités', detail: 'indicatif', montant: p.formalitesHT, groupe: 'emoluments' });
  if (p.valeurImmeubles > 0) {
    lignes.push({ libelle: 'Contribution de sécurité immobilière', detail: "0,10 % des immeubles (publication de l'attestation, min. 15 €)", montant: arrondi(csiPublication(p.valeurImmeubles)), groupe: 'taxes' });
  }
  lignes.push({ libelle: 'Débours', detail: 'indicatif, taxes de publication comprises', montant: p.debours, groupe: 'debours' });
  return finaliser(lignes, brut * (1 + maj / 100) + p.formalitesHT, p.departement);
}

/* ───────────── Cession de droits sociaux (art. 726 CGI) ───────────── */
export type TypeTitres = 'spi' | 'parts' | 'actions';

export const MINIMUM_PERCEPTION = 25; // art. 674 CGI

export interface ParamsCessionTitres {
  type: TypeTitres;
  prix: number;
  partsCedees: number;
  partsTotal: number;
}

export function droitsCessionTitres(p: ParamsCessionTitres) {
  let base = p.prix;
  let taux = 0;
  let abattement = 0;
  if (p.type === 'spi') taux = 5;
  else if (p.type === 'actions') taux = 0.1;
  else {
    taux = 3;
    abattement = p.partsTotal > 0 ? (23000 * Math.min(p.partsCedees, p.partsTotal)) / p.partsTotal : 0;
    base = Math.max(0, p.prix - abattement);
  }
  const droitsBruts = (base * taux) / 100;
  const droits = p.prix > 0 ? Math.max(MINIMUM_PERCEPTION, droitsBruts) : 0;
  return { taux, abattement: arrondi(abattement), base: arrondi(base), droits: arrondi(droits), minimumApplique: p.prix > 0 && droitsBruts < MINIMUM_PERCEPTION };
}
