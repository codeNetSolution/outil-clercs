import { Fraction } from './fraction';
import { tauxUsufruit } from './succession';
import type { Lien } from './succession';

/**
 * Dévolution légale simplifiée (Code civil, art. 734 à 767 et 1094-1).
 * Cas gérés : descendants (avec représentation), conjoint survivant (option légale ou donation
 * entre époux), père et mère, frères et sœurs (avec représentation).
 * Cas NON gérés (signalés) : ascendants ordinaires, collatéraux ordinaires, fente entre frères et
 * sœurs germains / consanguins / utérins, droit de retour, testament autre que la donation entre époux.
 */

export interface Souche {
  id: string;
  nom: string;
  vivant: boolean;
  /** Enfant issu des deux époux (pour l'option du conjoint) — utilisé pour les enfants uniquement. */
  commun: boolean;
  /** Nombre de descendants venant en représentation si la personne est prédécédée. */
  representants: number;
}

export type OptionLegale = 'usufruit' | 'quart';
export type OptionDDV = 'usufruit' | 'quartUsufruit' | 'quotite';

export interface FamilleDefunt {
  conjoint: boolean;
  ageConjoint: number;
  enfants: Souche[];
  pere: boolean;
  mere: boolean;
  freresSoeurs: Souche[];
  donationEntreEpoux: boolean;
  optionLegale: OptionLegale;
  optionDDV: OptionDDV;
}

export interface PartHeritier {
  nom: string;
  qualite: string;
  lien: Lien;
  pp: Fraction; // pleine propriété
  us: Fraction; // usufruit (fraction de la succession)
  np: Fraction; // nue-propriété (fraction de la succession)
  fractionAbattement: number; // 1, ou part de l'abattement en cas de représentation (art. 779 CGI)
}

export interface ResultatDevolution {
  heritiers: PartHeritier[];
  restant?: { fraction: Fraction; explication: string };
  explications: string[];
  avertissements: string[];
  optionConjointOuverte: boolean; // tous les enfants sont communs → option usufruit / quart
  quotiteDisponible?: Fraction;
  reserve?: Fraction;
}

const ZERO = Fraction.zero;
const part = (nom: string, qualite: string, lien: Lien, pp: Fraction, us = ZERO, np = ZERO, fractionAbattement = 1): PartHeritier => ({
  nom, qualite, lien, pp, us, np, fractionAbattement,
});

/** Souches qui viennent effectivement à la succession (vivants, ou prédécédés représentés). */
const souchesUtiles = (s: Souche[]) => s.filter((x) => x.vivant || x.representants > 0);

/** Répartit une fraction (pp, us, np) entre souches, puis entre représentants. */
function repartir(
  souches: Souche[],
  qualiteVivant: string,
  qualiteRepresentant: string,
  lienVivant: Lien,
  lienRepresentant: Lien,
  pp: Fraction,
  np: Fraction,
): PartHeritier[] {
  const n = souches.length;
  return souches.flatMap((s) => {
    if (s.vivant) return [part(s.nom, qualiteVivant, lienVivant, pp.div(n), ZERO, np.div(n))];
    const k = s.representants;
    return Array.from({ length: k }, (_, i) =>
      part(`Représentant ${i + 1} de ${s.nom}`, qualiteRepresentant, lienRepresentant, pp.div(n * k), ZERO, np.div(n * k), 1 / k),
    );
  });
}

export function quotiteDisponible(nbEnfants: number): Fraction {
  if (nbEnfants <= 0) return Fraction.un;
  if (nbEnfants === 1) return new Fraction(1, 2);
  if (nbEnfants === 2) return new Fraction(1, 3);
  return new Fraction(1, 4);
}

export function devolution(f: FamilleDefunt): ResultatDevolution {
  const explications: string[] = [];
  const avertissements: string[] = [];
  const enfants = souchesUtiles(f.enfants);
  const freres = souchesUtiles(f.freresSoeurs);
  const heritiers: PartHeritier[] = [];
  let restant: ResultatDevolution['restant'];
  const tousCommuns = enfants.length > 0 && f.enfants.every((e) => e.commun);

  if (f.enfants.some((e) => !e.vivant && e.representants === 0)) {
    avertissements.push("Un enfant prédécédé sans descendant n'est pas pris en compte (il ne laisse pas de souche).");
  }

  // ───── 1er ordre : descendants ─────
  if (enfants.length > 0) {
    const n = enfants.length;
    const qd = quotiteDisponible(n);
    const reserve = Fraction.un.moins(qd);
    explications.push(`${n} souche(s) de descendants : la succession est partagée par parts égales entre les souches (art. 734 et 744 C. civ.).`);
    if (enfants.some((e) => !e.vivant)) explications.push("Les descendants d'un enfant prédécédé viennent à sa place par représentation (art. 751 et s. C. civ.).");

    if (!f.conjoint) {
      heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', Fraction.un, ZERO));
    } else if (f.donationEntreEpoux) {
      explications.push('Donation entre époux : le conjoint choisit entre la quotité disponible en pleine propriété, 1/4 en pleine propriété et 3/4 en usufruit, ou la totalité en usufruit (art. 1094-1 C. civ.).');
      if (f.optionDDV === 'usufruit') {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', ZERO, Fraction.un));
        heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', ZERO, Fraction.un));
      } else if (f.optionDDV === 'quartUsufruit') {
        const q = new Fraction(1, 4);
        const t = new Fraction(3, 4);
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', q, t));
        heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', ZERO, t));
      } else {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', qd));
        heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', reserve, ZERO));
      }
    } else {
      const usufruit = tousCommuns && f.optionLegale === 'usufruit';
      if (tousCommuns) explications.push("Tous les enfants sont communs : le conjoint choisit l'usufruit de la totalité ou 1/4 en pleine propriété (art. 757 C. civ.).");
      else explications.push("Il existe au moins un enfant non commun : le conjoint reçoit 1/4 en pleine propriété, sans option (art. 757 C. civ.).");
      if (usufruit) {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', ZERO, Fraction.un));
        heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', ZERO, Fraction.un));
      } else {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', new Fraction(1, 4)));
        heritiers.push(...repartir(enfants, 'Enfant', 'Petit-enfant (représentation)', 'enfant', 'enfant', new Fraction(3, 4), ZERO));
      }
    }
    return { heritiers, explications, avertissements, optionConjointOuverte: tousCommuns, quotiteDisponible: qd, reserve };
  }

  // ───── Pas de descendant, conjoint survivant ─────
  if (f.conjoint) {
    const nbParents = (f.pere ? 1 : 0) + (f.mere ? 1 : 0);
    const partParents = new Fraction(nbParents, 4);
    heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', Fraction.un.moins(partParents)));
    if (f.pere) heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 4)));
    if (f.mere) heritiers.push(part('Mère', 'Parent', 'enfant', new Fraction(1, 4)));
    explications.push(
      nbParents
        ? `Sans descendant, le conjoint concourt avec les père et mère, qui reçoivent chacun 1/4 (art. 757-1 C. civ.).`
        : 'Sans descendant ni père et mère, le conjoint recueille toute la succession (art. 757-2 C. civ.).',
    );
    if (freres.length) explications.push('Les frères et sœurs sont exclus par le conjoint survivant.');
    if (!nbParents && freres.length) avertissements.push("Droit de retour des frères et sœurs sur les biens de famille reçus des parents (art. 757-3 C. civ.) : à examiner, non calculé.");
    return { heritiers, explications, avertissements, optionConjointOuverte: false };
  }

  // ───── 2e ordre : père, mère, frères et sœurs ─────
  const nbParents = (f.pere ? 1 : 0) + (f.mere ? 1 : 0);
  if (freres.length > 0) {
    const partParents = new Fraction(nbParents, 4);
    if (f.pere) heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 4)));
    if (f.mere) heritiers.push(part('Mère', 'Parent', 'enfant', new Fraction(1, 4)));
    heritiers.push(...repartir(freres, 'Frère / sœur', 'Neveu / nièce (représentation)', 'frereSoeur', 'neveuNiece', Fraction.un.moins(partParents), ZERO));
    explications.push(
      nbParents
        ? 'Chaque parent survivant reçoit 1/4 ; les frères et sœurs se partagent le reste (art. 738 C. civ.).'
        : 'Sans parent survivant, les frères et sœurs recueillent toute la succession (art. 737 C. civ.).',
    );
    if (freres.some((s) => !s.vivant)) explications.push("Les descendants d'un frère ou d'une sœur prédécédé viennent par représentation (art. 752-2 C. civ.).");
    avertissements.push('Frères et sœurs supposés tous germains (mêmes père et mère) : en présence de demi-frères ou demi-sœurs, le partage par branches (art. 738-2) doit être appliqué.');
    return { heritiers, explications, avertissements, optionConjointOuverte: false };
  }
  if (nbParents === 2) {
    heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 2)), part('Mère', 'Parent', 'enfant', new Fraction(1, 2)));
    explications.push('Sans descendant, conjoint, frère ni sœur, les père et mère succèdent chacun pour moitié (art. 736 C. civ.).');
    return { heritiers, explications, avertissements, optionConjointOuverte: false };
  }
  if (nbParents === 1) {
    heritiers.push(part(f.pere ? 'Père' : 'Mère', 'Parent', 'enfant', new Fraction(1, 2)));
    restant = { fraction: new Fraction(1, 2), explication: "Moitié dévolue à l'autre branche (ascendants ou collatéraux de cette branche) : à déterminer." };
    explications.push('La succession se divise par moitié entre les deux branches ; le parent survivant recueille la moitié de sa branche (art. 738-1 et 746 C. civ.).');
    return { heritiers, restant, explications, avertissements, optionConjointOuverte: false };
  }

  restant = { fraction: Fraction.un, explication: 'Ni descendant, ni conjoint, ni parent, ni frère ou sœur : ascendants ordinaires ou collatéraux ordinaires (cas non géré par cet outil).' };
  return { heritiers, restant, explications, avertissements, optionConjointOuverte: false };
}

/** Valeur fiscale de chaque part (usufruit évalué selon l'art. 669 CGI en fonction de l'âge du conjoint). */
export function valoriser(r: ResultatDevolution, actifNet: number, ageUsufruitier: number) {
  const u = tauxUsufruit(ageUsufruitier) / 100;
  return r.heritiers.map((h) => {
    const valeur = actifNet * (h.pp.valeur + h.us.valeur * u + h.np.valeur * (1 - u));
    return { ...h, valeur, pourcentage: actifNet ? (valeur / actifNet) * 100 : 0 };
  });
}
