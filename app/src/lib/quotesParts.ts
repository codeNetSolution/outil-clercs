import { Fraction } from './fraction';
import { devolution, type FamilleDefunt, type OptionDDV, type OptionLegale, type Souche } from './devolution';
import { tauxUsufruit } from './succession';

/**
 * Quotes-parts d'un bien immobilier au fil de décès successifs dans une famille
 * (père, mère, enfants communs). À chaque décès :
 *  1. l'usufruit dont le défunt était titulaire s'éteint (art. 617 C. civ.) : les nus-propriétaires deviennent pleins propriétaires ;
 *  2. les droits du défunt (pleine propriété ou nue-propriété) sont dévolus selon la loi (moteur « Qui hérite ? ») ;
 *  3. lorsqu'une même personne réunit l'usufruit et la nue-propriété d'une même part, ils se confondent en pleine propriété (art. 617 C. civ.).
 * Hypothèse : les enfants qui décèdent n'ont ni conjoint ni descendant.
 */

export type OptionConjoint =
  | { type: 'legale'; option: OptionLegale }
  | { type: 'ddv'; option: OptionDDV; cantonnementPct?: number };

export interface FamilleBien {
  pere: { id: string; nom: string; naissance: string };
  mere: { id: string; nom: string; naissance: string };
  maries: boolean;
  enfants: { id: string; nom: string }[];
}

export interface Deces {
  id: string;
  personneId: string;
  date: string;
  optionConjoint: OptionConjoint;
}

/** Une part du bien : `usufruitier` = null pour la pleine propriété ; `proprietaires` = parts absolues du bien. */
type Lots = Map<string, Map<string, Fraction>>; // clé : id de l'usufruitier ('' = pleine propriété)

export interface Detention {
  id: string;
  nom: string;
  pp: Fraction;
  us: Fraction;
  np: Fraction;
}

/** Ce que transmet une personne à son décès. */
export interface Transmission {
  defuntId: string;
  defuntNom: string;
  estParent: boolean;
  pp: Fraction; // pleine propriété détenue au décès
  np: Fraction; // nue-propriété détenue au décès
  usEteint: Fraction; // usufruit éteint par le décès (non transmis)
  recu: (Detention & { lien: 'conjoint' | 'enfant' | 'parent' | 'frereSoeur' | 'autre' })[];
  extinction: { id: string; nom: string; part: Fraction }[]; // nus-propriétaires devenus pleins propriétaires
}

export interface Etape {
  titre: string;
  date?: string;
  transmission?: Transmission;
  detentions: Detention[];
  explications: string[];
  avertissements: string[];
  nonAttribue: Fraction;
}

export const NON_ATTRIBUE = '__non_attribue__';

const ajouter = (m: Map<string, Fraction>, id: string, f: Fraction) => {
  if (f.nul) return;
  m.set(id, (m.get(id) ?? Fraction.zero).plus(f));
};

const lot = (lots: Lots, usufruitier: string) => {
  if (!lots.has(usufruitier)) lots.set(usufruitier, new Map());
  return lots.get(usufruitier)!;
};

function cloner(lots: Lots): Lots {
  return new Map([...lots].map(([k, v]) => [k, new Map(v)]));
}

/** Réunion de l'usufruit et de la nue-propriété sur une même tête. */
function consolider(lots: Lots, notes: string[], nom: (id: string) => string) {
  for (const [u, proprietaires] of lots) {
    if (!u) continue;
    const c = proprietaires.get(u);
    if (c && !c.nul) {
      proprietaires.delete(u);
      ajouter(lot(lots, ''), u, c);
      notes.push(`${nom(u)} réunit l'usufruit et la nue-propriété de ${c} du bien : cette part devient de la pleine propriété.`);
    }
    if (proprietaires.size === 0) lots.delete(u);
  }
}

export function calculerQuotesParts(famille: FamilleBien, initial: Map<string, Fraction>, deces: Deces[]): Etape[] {
  const noms = new Map<string, string>([
    [famille.pere.id, famille.pere.nom || 'Père'],
    [famille.mere.id, famille.mere.nom || 'Mère'],
    ...famille.enfants.map((e) => [e.id, e.nom || 'Enfant'] as [string, string]),
    [NON_ATTRIBUE, 'Non attribué (à déterminer)'],
  ]);
  const nom = (id: string) => noms.get(id) ?? id;
  const vivants = new Set([famille.pere.id, famille.mere.id, ...famille.enfants.map((e) => e.id)]);

  let lots: Lots = new Map([['', new Map(initial)]]);
  const etapes: Etape[] = [photo('Situation initiale', undefined, lots, [], [])];

  for (const d of [...deces].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))) {
    const explications: string[] = [];
    const avertissements: string[] = [];
    if (!vivants.has(d.personneId)) {
      avertissements.push(`${nom(d.personneId)} est déjà décédé(e) : ce décès est ignoré.`);
      etapes.push(photo(`Décès de ${nom(d.personneId)}`, d.date, lots, explications, avertissements));
      continue;
    }
    const x = d.personneId;
    const estParent = x === famille.pere.id || x === famille.mere.id;
    vivants.delete(x);

    // Famille du défunt au jour du décès
    const souche = (id: string): Souche => ({ id, nom: id, etat: vivants.has(id) ? 'vivant' : 'predecede', commun: true, representants: 0 });
    const autreParent = x === famille.pere.id ? famille.mere.id : famille.pere.id;
    const f: FamilleDefunt = estParent
      ? {
          conjoint: famille.maries && vivants.has(autreParent),
          ageConjoint: 70,
          enfants: famille.enfants.map((e) => souche(e.id)),
          pere: false,
          mere: false,
          freresSoeurs: [],
          donationEntreEpoux: d.optionConjoint.type === 'ddv',
          optionLegale: d.optionConjoint.type === 'legale' ? d.optionConjoint.option : 'quart',
          optionDDV: d.optionConjoint.type === 'ddv' ? d.optionConjoint.option : 'usufruit',
          cantonnementPct: d.optionConjoint.type === 'ddv' ? d.optionConjoint.cantonnementPct : undefined,
        }
      : {
          conjoint: false,
          ageConjoint: 70,
          enfants: [],
          pere: vivants.has(famille.pere.id),
          mere: vivants.has(famille.mere.id),
          freresSoeurs: famille.enfants.filter((e) => e.id !== x).map((e) => souche(e.id)),
          donationEntreEpoux: false,
          optionLegale: 'quart',
          optionDDV: 'usufruit',
        };
    const dev = devolution(f);
    explications.push(...dev.explications);
    avertissements.push(...dev.avertissements);
    if (!estParent) avertissements.push(`Hypothèse : ${nom(x)} n'a ni conjoint ni descendant.`);

    const idHeritier = (h: (typeof dev.heritiers)[number]) =>
      h.qualite === 'Conjoint' ? autreParent : h.nom === 'Père' ? famille.pere.id : h.nom === 'Mère' ? famille.mere.id : h.nom;

    const suivant = cloner(lots);

    // Ce que détenait le défunt
    const ppDefunt = lots.get('')?.get(x) ?? Fraction.zero;
    let npDefunt = Fraction.zero;
    for (const [u, p] of lots) if (u && p.has(x)) npDefunt = npDefunt.plus(p.get(x)!);
    const recu = new Map<string, { pp: Fraction; us: Fraction; np: Fraction }>();
    const recevoir = (id: string, champ: 'pp' | 'us' | 'np', f: Fraction) => {
      if (f.nul) return;
      const r = recu.get(id) ?? { pp: Fraction.zero, us: Fraction.zero, np: Fraction.zero };
      r[champ] = r[champ].plus(f);
      recu.set(id, r);
    };
    const extinction: Transmission['extinction'] = [];
    let usEteint = Fraction.zero;

    // 1. Extinction de l'usufruit du défunt
    const usufruit = suivant.get(x);
    if (usufruit) {
      suivant.delete(x);
      for (const [id, part] of usufruit) {
        ajouter(lot(suivant, ''), id, part);
        usEteint = usEteint.plus(part);
        extinction.push({ id, nom: nom(id), part });
      }
      explications.push(`L'usufruit de ${nom(x)} s'éteint à son décès : les nus-propriétaires deviennent pleins propriétaires.`);
    }

    // 2. Dévolution des droits du défunt
    let approximation = false;
    for (const [u, proprietaires] of [...suivant]) {
      const s = proprietaires.get(x);
      if (!s) continue;
      proprietaires.delete(x);
      if (proprietaires.size === 0) suivant.delete(u);
      for (const h of dev.heritiers) {
        const id = idHeritier(h);
        if (!u) {
          ajouter(lot(suivant, ''), id, s.fois(h.pp));
          recevoir(id, 'pp', s.fois(h.pp));
          if (!h.us.nul) recevoir(id, 'us', s.fois(h.us));
          if (!h.np.nul) {
            const usufruitier = dev.heritiers.find((k) => !k.us.nul);
            if (usufruitier) ajouter(lot(suivant, idHeritier(usufruitier)), id, s.fois(h.np));
            recevoir(id, 'np', s.fois(h.np));
          }
        } else {
          // Le défunt n'avait que la nue-propriété : ses héritiers recueillent de la nue-propriété.
          ajouter(lot(suivant, u), id, s.fois(h.pp).plus(s.fois(h.np)));
          recevoir(id, 'np', s.fois(h.pp).plus(s.fois(h.np)));
          if (!h.us.nul) approximation = true;
        }
      }
      if (dev.restant) {
        ajouter(lot(suivant, u), NON_ATTRIBUE, s.fois(dev.restant.fraction));
        recevoir(NON_ATTRIBUE, u ? 'np' : 'pp', s.fois(dev.restant.fraction));
      }
    }
    if (approximation) avertissements.push("Usufruit portant sur une nue-propriété (usufruit successif) : non géré, la part correspondante est attribuée aux nus-propriétaires.");

    // 3. Réunion usufruit / nue-propriété
    consolider(suivant, explications, nom);
    lots = suivant;
    if (!usEteint.nul) explications.push("L'extinction de l'usufruit au décès de l'usufruitier ne donne lieu à aucun droit de succession (art. 1133 CGI).");
    const lienDe = (id: string): Transmission['recu'][number]['lien'] => {
      if (estParent) return id === autreParent ? 'conjoint' : 'enfant';
      if (id === famille.pere.id || id === famille.mere.id) return 'parent';
      return famille.enfants.some((e) => e.id === id) ? 'frereSoeur' : 'autre';
    };
    const transmission: Transmission = {
      defuntId: x,
      defuntNom: nom(x),
      estParent,
      pp: ppDefunt,
      np: npDefunt,
      usEteint,
      recu: [...recu].map(([id, r]) => ({ id, nom: nom(id), ...r, lien: lienDe(id) })),
      extinction,
    };
    const etape = photo(`Décès de ${nom(x)}`, d.date, lots, explications, avertissements);
    etape.transmission = transmission;
    etapes.push(etape);
  }
  return etapes;

  function photo(titre: string, date: string | undefined, l: Lots, explications: string[], avertissements: string[]): Etape {
    const ids = new Set<string>();
    for (const [u, p] of l) {
      if (u) ids.add(u);
      for (const id of p.keys()) ids.add(id);
    }
    const detentions: Detention[] = [...ids]
      .filter((id) => id !== NON_ATTRIBUE)
      .map((id) => {
        let np = Fraction.zero;
        let us = Fraction.zero;
        for (const [u, p] of l) {
          if (u === id) for (const part of p.values()) us = us.plus(part);
          if (u && p.has(id)) np = np.plus(p.get(id)!);
        }
        return { id, nom: nom(id), pp: l.get('')?.get(id) ?? Fraction.zero, us, np };
      })
      .filter((dt) => !(dt.pp.nul && dt.us.nul && dt.np.nul))
      .sort((a, b) => b.pp.plus(b.us).plus(b.np).valeur - a.pp.plus(a.us).plus(a.np).valeur);
    let nonAttribue = Fraction.zero;
    for (const p of l.values()) if (p.has(NON_ATTRIBUE)) nonAttribue = nonAttribue.plus(p.get(NON_ATTRIBUE)!);
    return { titre, date, detentions, explications, avertissements, nonAttribue };
  }
}

/** Âge révolu à une date. */
export function age(naissance: string, date: string): number | undefined {
  if (!naissance || !date) return undefined;
  const [a1, m1, j1] = naissance.split('-').map(Number);
  const [a2, m2, j2] = date.split('-').map(Number);
  let n = a2 - a1;
  if (m2 < m1 || (m2 === m1 && j2 < j1)) n--;
  return n;
}

/** Valeur de chaque détention : usufruit et nue-propriété selon l'âge de l'usufruitier (art. 669 CGI). */
export function valoriserDetentions(detentions: Detention[], valeurBien: number, ageUsufruitier: number | undefined) {
  const u = ageUsufruitier !== undefined ? tauxUsufruit(ageUsufruitier) / 100 : undefined;
  return detentions.map((d) => ({
    ...d,
    valeur: u === undefined && (!d.us.nul || !d.np.nul) ? undefined : valeurBien * (d.pp.valeur + d.us.valeur * (u ?? 0) + d.np.valeur * (1 - (u ?? 0))),
  }));
}
