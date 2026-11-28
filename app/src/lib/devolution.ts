import { Fraction } from './fraction';
import { tauxUsufruit } from './succession';
import type { Lien } from './succession';

/**
 * Dévolution légale (Code civil, art. 734 à 767, 913, 914-1 et 1094-1).
 *
 * Gérés : descendants (avec représentation), conjoint survivant (option légale ou donation entre époux),
 * père et mère, frères et sœurs germains ou demi-frères et demi-sœurs (parts égales depuis le 1er juillet 2002,
 * avec représentation), ascendants ordinaires et collatéraux ordinaires jusqu'au 6e degré (fente entre
 * branches, art. 747 à 750), renonciation (art. 805 et 754), legs de tout ou partie de la quotité disponible.
 * Non gérés (signalés) : droit de retour, rapport et réduction des libéralités, testaments autres qu'un legs
 * unique, imputation des libéralités sur les droits du conjoint (art. 758-5 et 758-6).
 */

export type EtatSouche = 'vivant' | 'predecede' | 'renonce';

export interface Souche {
  id: string;
  nom: string;
  etat: EtatSouche;
  /** Enfant issu des deux époux (pour l'option du conjoint) — enfants uniquement. */
  commun: boolean;
  /** Nombre de descendants venant en représentation (prédécédé ou renonçant). */
  representants: number;
}

export type OptionLegale = 'usufruit' | 'quart';
export type OptionDDV = 'usufruit' | 'quartUsufruit' | 'quotite' | 'cantonnement';

/** Ascendants ou collatéraux ordinaires d'une branche : degré du plus proche et nombre à ce degré. */
export interface ParentsBranche {
  nombre: number;
  degre: number; // ascendants : 2 = grands-parents, 3 = arrière-grands-parents ; collatéraux : 3 à 6
}

export interface Legs {
  actif: boolean;
  beneficiaire: string;
  lien: Lien; // 'conjoint' pour un partenaire de PACS (même régime fiscal), 'tiers'…
  pourcentageQD: number; // part de la quotité disponible léguée (100 = toute la quotité disponible)
}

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
  /** Cantonnement (art. 1094-1 al. 3 C. civ.) : part de la succession recueillie en usufruit, en % (25 = 1/4). */
  cantonnementPct?: number;
  ascendantsPaternels?: ParentsBranche;
  ascendantsMaternels?: ParentsBranche;
  collaterauxPaternels?: ParentsBranche;
  collaterauxMaternels?: ParentsBranche;
  legs?: Legs;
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
const UN = Fraction.un;
const part = (nom: string, qualite: string, lien: Lien, pp: Fraction, us = ZERO, np = ZERO, fractionAbattement = 1): PartHeritier => ({
  nom, qualite, lien, pp, us, np, fractionAbattement,
});

/** Souches qui viennent effectivement à la succession (vivantes, ou représentées). */
const souchesUtiles = (s: Souche[]) => s.filter((x) => x.etat === 'vivant' || x.representants > 0);

const DEGRES_ASC: Record<number, string> = { 2: 'Grand-parent', 3: 'Arrière-grand-parent', 4: 'Ascendant (4e degré)' };
const DEGRES_COL: Record<number, string> = {
  3: 'Oncle / tante',
  4: 'Cousin germain / grand-oncle',
  5: 'Collatéral au 5e degré',
  6: 'Collatéral au 6e degré',
};

/** Lien fiscal d'un collatéral ordinaire : jusqu'au 4e degré 55 %, au-delà 60 % (art. 777 CGI). */
const lienCollateral = (degre: number): Lien => (degre <= 4 ? 'parent4eDegre' : 'tiers');

interface OptionsRepartition {
  qualiteVivant: string;
  qualiteRepresentant: string;
  lienVivant: Lien;
  lienRepresentant: Lien;
  partageAbattement: boolean; // représentation fiscale : les représentants se partagent l'abattement de leur auteur
}

/** Répartit une fraction (pp, np) entre souches, puis entre représentants. */
function repartir(souches: Souche[], o: OptionsRepartition, pp: Fraction, np: Fraction): PartHeritier[] {
  const n = souches.length;
  return souches.flatMap((s) => {
    if (s.etat === 'vivant') return [part(s.nom, o.qualiteVivant, o.lienVivant, pp.div(n), ZERO, np.div(n))];
    const k = s.representants;
    return Array.from({ length: k }, (_, i) =>
      part(`Représentant ${i + 1} de ${s.nom}`, o.qualiteRepresentant, o.lienRepresentant, pp.div(n * k), ZERO, np.div(n * k), o.partageAbattement ? 1 / k : 1),
    );
  });
}

const OPT_ENFANTS: OptionsRepartition = {
  qualiteVivant: 'Enfant',
  qualiteRepresentant: 'Petit-enfant (représentation)',
  lienVivant: 'enfant',
  lienRepresentant: 'enfant',
  partageAbattement: true,
};

/** Répartit une fraction entre les membres d'une branche (même degré, par tête). */
function branche(b: ParentsBranche, cote: string, libelles: Record<number, string>, lien: Lien, fraction: Fraction): PartHeritier[] {
  return Array.from({ length: b.nombre }, (_, i) =>
    part(`${libelles[b.degre] ?? `Parent au ${b.degre}e degré`}${b.nombre > 1 ? ` n° ${i + 1}` : ''}`, `Branche ${cote}`, lien, fraction.div(b.nombre)),
  );
}

export function quotiteDisponible(nbEnfants: number): Fraction {
  if (nbEnfants <= 0) return UN;
  if (nbEnfants === 1) return new Fraction(1, 2);
  if (nbEnfants === 2) return new Fraction(1, 3);
  return new Fraction(1, 4);
}

const vide = (b?: ParentsBranche) => !b || b.nombre <= 0;

/** Dévolution légale, sans libéralité (hors donation entre époux). */
function devolutionLegale(f: FamilleDefunt): ResultatDevolution {
  const explications: string[] = [];
  const avertissements: string[] = [];
  const enfants = souchesUtiles(f.enfants);
  const freres = souchesUtiles(f.freresSoeurs);
  const heritiers: PartHeritier[] = [];
  const tousCommuns = enfants.length > 0 && f.enfants.every((e) => e.commun);
  const res = (extra: Partial<ResultatDevolution> = {}): ResultatDevolution => ({ heritiers, explications, avertissements, optionConjointOuverte: false, ...extra });

  for (const s of [...f.enfants, ...f.freresSoeurs]) {
    if (s.etat === 'renonce' && s.representants > 0) {
      avertissements.push(`${s.nom} renonce et est représenté par ses descendants (art. 754 C. civ.) : le traitement fiscal de cette représentation est à vérifier.`);
    }
  }
  if (f.enfants.some((e) => e.etat !== 'vivant' && e.representants === 0)) {
    explications.push("Un enfant prédécédé ou renonçant sans descendant représentant ne compte pas : sa part accroît celle des autres (art. 805 C. civ.).");
  }

  // ───── 1er ordre : descendants ─────
  if (enfants.length > 0) {
    const n = enfants.length;
    const qd = quotiteDisponible(n);
    const reserve = UN.moins(qd);
    explications.push(`${n} souche(s) de descendants : partage par parts égales entre les souches (art. 734 et 744 C. civ.).`);
    if (enfants.some((e) => e.etat !== 'vivant')) explications.push("Les descendants d'un enfant prédécédé ou renonçant viennent à sa place par représentation (art. 751 à 755 C. civ.).");

    if (!f.conjoint) {
      heritiers.push(...repartir(enfants, OPT_ENFANTS, UN, ZERO));
    } else if (f.donationEntreEpoux) {
      explications.push('Donation entre époux : le conjoint choisit entre la quotité disponible en pleine propriété, 1/4 en pleine propriété et 3/4 en usufruit, ou la totalité en usufruit (art. 1094-1 C. civ.).');
      if (f.optionDDV === 'usufruit') {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', ZERO, UN), ...repartir(enfants, OPT_ENFANTS, ZERO, UN));
      } else if (f.optionDDV === 'cantonnement') {
        const c = new Fraction(Math.round(Math.min(100, Math.max(0, f.cantonnementPct ?? 25)) * 100), 10000);
        explications.push(`Le conjoint cantonne son émolument à l'usufruit de ${c} de la succession (art. 1094-1 al. 3 C. civ.) : les enfants recueillent la nue-propriété de cette part et la pleine propriété du reste.`);
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', ZERO, c), ...repartir(enfants, OPT_ENFANTS, UN.moins(c), c));
      } else if (f.optionDDV === 'quartUsufruit') {
        const t = new Fraction(3, 4);
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', new Fraction(1, 4), t), ...repartir(enfants, OPT_ENFANTS, ZERO, t));
      } else {
        heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', qd), ...repartir(enfants, OPT_ENFANTS, reserve, ZERO));
      }
    } else {
      const usufruit = tousCommuns && f.optionLegale === 'usufruit';
      explications.push(
        tousCommuns
          ? "Tous les enfants sont communs : le conjoint choisit l'usufruit de la totalité ou 1/4 en pleine propriété (art. 757 C. civ.)."
          : 'Il existe au moins un enfant non commun : le conjoint reçoit 1/4 en pleine propriété, sans option (art. 757 C. civ.).',
      );
      if (usufruit) heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', ZERO, UN), ...repartir(enfants, OPT_ENFANTS, ZERO, UN));
      else heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', new Fraction(1, 4)), ...repartir(enfants, OPT_ENFANTS, new Fraction(3, 4), ZERO));
    }
    return res({ optionConjointOuverte: tousCommuns, quotiteDisponible: qd, reserve });
  }

  const nbParents = (f.pere ? 1 : 0) + (f.mere ? 1 : 0);

  // ───── Conjoint sans descendant ─────
  if (f.conjoint) {
    heritiers.push(part('Conjoint survivant', 'Conjoint', 'conjoint', UN.moins(new Fraction(nbParents, 4))));
    if (f.pere) heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 4)));
    if (f.mere) heritiers.push(part('Mère', 'Parent', 'enfant', new Fraction(1, 4)));
    explications.push(
      nbParents
        ? 'Sans descendant, le conjoint concourt avec les père et mère, qui reçoivent chacun 1/4 (art. 757-1 C. civ.).'
        : 'Sans descendant ni père et mère, le conjoint recueille toute la succession (art. 757-2 C. civ.).',
    );
    if (freres.length) explications.push('Les frères et sœurs sont exclus par le conjoint survivant.');
    if (!nbParents && freres.length) avertissements.push("Droit de retour des frères et sœurs sur les biens de famille reçus des parents (art. 757-3 C. civ.) : à examiner, non calculé.");
    if (!nbParents && (!vide(f.ascendantsPaternels) || !vide(f.ascendantsMaternels))) {
      avertissements.push('Les ascendants autres que les père et mère, dans le besoin, disposent d\'une créance d\'aliments contre la succession (art. 758 C. civ.).');
    }
    return res({ quotiteDisponible: new Fraction(3, 4), reserve: new Fraction(1, 4) });
  }

  // ───── 2e ordre : père, mère, frères et sœurs ─────
  if (freres.length > 0) {
    const plusieursSouches = freres.length >= 2;
    if (f.pere) heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 4)));
    if (f.mere) heritiers.push(part('Mère', 'Parent', 'enfant', new Fraction(1, 4)));
    heritiers.push(
      ...repartir(
        freres,
        {
          qualiteVivant: 'Frère / sœur',
          qualiteRepresentant: 'Neveu / nièce (représentation)',
          lienVivant: 'frereSoeur',
          // Représentation fiscale en ligne collatérale : tarif et abattement des frères et sœurs partagés,
          // seulement s'il y a plusieurs souches (art. 779 IV CGI) ; sinon abattement personnel de 7 967 € et 55 %.
          lienRepresentant: plusieursSouches ? 'frereSoeur' : 'neveuNiece',
          partageAbattement: plusieursSouches,
        },
        UN.moins(new Fraction(nbParents, 4)),
        ZERO,
      ),
    );
    explications.push(
      nbParents
        ? 'Chaque parent survivant reçoit 1/4 ; les frères et sœurs se partagent le reste (art. 738 C. civ.).'
        : 'Sans parent survivant, les frères et sœurs recueillent toute la succession (art. 737 C. civ.).',
    );
    explications.push('Frères et sœurs germains, demi-frères et demi-sœurs partagent par parts égales (successions ouvertes depuis le 1er juillet 2002).');
    if (freres.some((s) => s.etat !== 'vivant')) {
      explications.push(
        plusieursSouches
          ? "Les neveux et nièces viennent par représentation (art. 752-2 C. civ.) : fiscalement, ils se partagent l'abattement de 15 932 € et bénéficient du tarif des frères et sœurs (art. 779 IV CGI)."
          : "Une seule souche de frère ou sœur : les neveux et nièces bénéficient de leur abattement personnel de 7 967 € et du taux de 55 %.",
      );
    }
    return res();
  }
  if (nbParents === 2) {
    heritiers.push(part('Père', 'Parent', 'enfant', new Fraction(1, 2)), part('Mère', 'Parent', 'enfant', new Fraction(1, 2)));
    explications.push('Sans descendant, conjoint, frère ni sœur, les père et mère succèdent chacun pour moitié (art. 736 C. civ.).');
    return res();
  }
  if (nbParents === 1) {
    const cote = f.pere ? 'maternelle' : 'paternelle';
    const autres = f.pere ? f.ascendantsMaternels : f.ascendantsPaternels;
    heritiers.push(part(f.pere ? 'Père' : 'Mère', 'Parent', 'enfant', new Fraction(1, 2)));
    explications.push(`Le parent survivant reçoit la moitié ; l'autre moitié revient aux ascendants de la branche ${cote} (art. 738-1 C. civ.).`);
    if (!vide(autres)) {
      heritiers.push(...branche(autres!, cote, DEGRES_ASC, 'enfant', new Fraction(1, 2)));
      return res();
    }
    return res({
      restant: {
        fraction: new Fraction(1, 2),
        explication: `Aucun ascendant dans la branche ${cote} n'est indiqué : la dévolution de cette moitié est à vérifier.`,
      },
    });
  }

  // ───── 3e ordre : ascendants ordinaires (fente, art. 747 et 748) ─────
  const ap = f.ascendantsPaternels;
  const am = f.ascendantsMaternels;
  if (!vide(ap) || !vide(am)) {
    const deux = !vide(ap) && !vide(am);
    const moitie = deux ? new Fraction(1, 2) : UN;
    if (!vide(ap)) heritiers.push(...branche(ap!, 'paternelle', DEGRES_ASC, 'enfant', moitie));
    if (!vide(am)) heritiers.push(...branche(am!, 'maternelle', DEGRES_ASC, 'enfant', moitie));
    explications.push(
      deux
        ? 'Succession dévolue aux ascendants : moitié à la branche paternelle, moitié à la branche maternelle ; dans chaque branche, le plus proche en degré hérite, par tête (art. 747 et 748 C. civ.).'
        : "À défaut d'ascendant dans une branche, les ascendants de l'autre branche recueillent toute la succession (art. 748 C. civ.).",
    );
    return res();
  }

  // ───── 4e ordre : collatéraux ordinaires jusqu'au 6e degré (fente, art. 745, 749 et 750) ─────
  const cp = f.collaterauxPaternels && f.collaterauxPaternels.degre <= 6 ? f.collaterauxPaternels : undefined;
  const cm = f.collaterauxMaternels && f.collaterauxMaternels.degre <= 6 ? f.collaterauxMaternels : undefined;
  if (!vide(cp) || !vide(cm)) {
    const deux = !vide(cp) && !vide(cm);
    const moitie = deux ? new Fraction(1, 2) : UN;
    if (!vide(cp)) heritiers.push(...branche(cp!, 'paternelle', DEGRES_COL, lienCollateral(cp!.degre), moitie));
    if (!vide(cm)) heritiers.push(...branche(cm!, 'maternelle', DEGRES_COL, lienCollateral(cm!.degre), moitie));
    explications.push(
      deux
        ? 'Succession dévolue aux collatéraux ordinaires : moitié par branche ; dans chaque branche, le plus proche en degré hérite, par tête (art. 749 et 750 C. civ.).'
        : "À défaut de collatéral dans une branche, ceux de l'autre branche recueillent toute la succession (art. 750 C. civ.).",
    );
    explications.push('Les collatéraux ordinaires ne succèdent pas au-delà du 6e degré (art. 745 C. civ.).');
    return res({});
  }

  return res({
    restant: { fraction: UN, explication: "Aucun héritier jusqu'au 6e degré : la succession est vacante et revient à l'État (art. 724 et 811 C. civ.)." },
  });
}

/** Dévolution légale, puis application d'un éventuel legs de tout ou partie de la quotité disponible. */
export function devolution(f: FamilleDefunt): ResultatDevolution {
  const r = devolutionLegale(f);
  const legs = f.legs;
  if (!legs?.actif || legs.pourcentageQD <= 0) return r;

  const enfants = souchesUtiles(f.enfants).length;
  const qd = enfants ? quotiteDisponible(enfants) : f.conjoint ? new Fraction(3, 4) : UN;
  const pctLegs = Math.min(100, legs.pourcentageQD);
  const l = qd.fois(new Fraction(Math.round(pctLegs * 100), 10000));
  const reste = UN.moins(l);

  const heritiers = r.heritiers
    .map((h) => ({ ...h, pp: h.pp.fois(reste), us: h.us.fois(reste), np: h.np.fois(reste) }))
    .filter((h) => !(h.pp.nul && h.us.nul && h.np.nul));
  heritiers.push(part(legs.beneficiaire || 'Légataire', 'Légataire', legs.lien, l));
  return {
    ...r,
    heritiers,
    restant: r.restant ? { ...r.restant, fraction: r.restant.fraction.fois(reste) } : undefined,
    quotiteDisponible: qd,
    reserve: UN.moins(qd),
    explications: [
      ...r.explications,
      `Legs de ${pctLegs === 100 ? 'la totalité' : `${pctLegs} %`} de la quotité disponible (${qd}), soit ${l} de la succession ; les héritiers se partagent le reste selon la loi.`,
      ...(enfants ? [] : f.conjoint ? ["En l'absence de descendant, le conjoint est héritier réservataire du quart (art. 914-1 C. civ.)."] : []),
    ],
    avertissements: [
      ...r.avertissements,
      legs.lien === 'conjoint'
        ? "Partenaire de PACS : il n'hérite qu'en vertu d'un testament, mais est exonéré de droits de succession (art. 796-0 bis CGI)."
        : 'Légataire non parent : droits de succession au taux de 60 % après un abattement de 1 594 €.',
      ...(f.conjoint && enfants
        ? ["Calcul simplifié : les droits du conjoint sont réduits proportionnellement ; l'imputation des libéralités sur ses droits légaux (art. 758-5 et 758-6 C. civ.) peut modifier le résultat."]
        : []),
    ],
  };
}

/** Valeur fiscale de chaque part (usufruit évalué selon l'art. 669 CGI en fonction de l'âge du conjoint). */
export function valoriser(r: ResultatDevolution, actifNet: number, ageUsufruitier: number) {
  const u = tauxUsufruit(ageUsufruitier) / 100;
  return r.heritiers.map((h) => {
    const valeur = actifNet * (h.pp.valeur + h.us.valeur * u + h.np.valeur * (1 - u));
    return { ...h, valeur, pourcentage: actifNet ? (valeur / actifNet) * 100 : 0 };
  });
}
