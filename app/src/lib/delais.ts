/**
 * Calcul des délais usuels d'un dossier. Toutes les dates sont des chaînes ISO « AAAA-MM-JJ »
 * manipulées en UTC pour éviter les décalages de fuseau horaire.
 */

const versDate = (iso: string) => {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j));
};
const versIso = (d: Date) => d.toISOString().slice(0, 10);

export function ajouterJours(iso: string, n: number): string {
  const d = versDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return versIso(d);
}

/**
 * Ajoute des mois selon l'art. 641 du CPC : le délai expire le jour du dernier mois qui porte
 * le même quantième ; à défaut d'un quantième identique, le dernier jour du mois.
 */
export function ajouterMois(iso: string, n: number): string {
  const d = versDate(iso);
  const jour = d.getUTCDate();
  const cible = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const dernierJour = new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth() + 1, 0)).getUTCDate();
  cible.setUTCDate(Math.min(jour, dernierJour));
  return versIso(cible);
}

/** Dimanche de Pâques (algorithme de Meeus / Jones / Butcher). */
export function paques(annee: number): string {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return versIso(new Date(Date.UTC(annee, mois - 1, jour)));
}

/** Jours fériés légaux en France (droit commun, hors spécificités d'Alsace-Moselle et d'outre-mer). */
export function joursFeries(annee: number): Map<string, string> {
  const p = paques(annee);
  const f = new Map<string, string>([
    [`${annee}-01-01`, 'Jour de l\'an'],
    [ajouterJours(p, 1), 'Lundi de Pâques'],
    [`${annee}-05-01`, 'Fête du Travail'],
    [`${annee}-05-08`, 'Victoire 1945'],
    [ajouterJours(p, 39), 'Ascension'],
    [ajouterJours(p, 50), 'Lundi de Pentecôte'],
    [`${annee}-07-14`, 'Fête nationale'],
    [`${annee}-08-15`, 'Assomption'],
    [`${annee}-11-01`, 'Toussaint'],
    [`${annee}-11-11`, 'Armistice 1918'],
    [`${annee}-12-25`, 'Noël'],
  ]);
  return f;
}

export function estJourFerie(iso: string): string | undefined {
  return joursFeries(Number(iso.slice(0, 4))).get(iso);
}

export function estOuvrable(iso: string): boolean {
  const j = versDate(iso).getUTCDay();
  return j !== 0 && j !== 6 && !estJourFerie(iso);
}

/** Art. 642 du CPC : un délai qui expire un samedi, un dimanche ou un jour férié est prorogé au premier jour ouvrable suivant. */
export function proroger(iso: string): { date: string; proroge: boolean; motif?: string } {
  let d = iso;
  let motif: string | undefined;
  while (!estOuvrable(d)) {
    if (!motif) {
      const jour = versDate(d).getUTCDay();
      motif = estJourFerie(d) ?? (jour === 6 ? 'samedi' : 'dimanche');
    }
    d = ajouterJours(d, 1);
  }
  return { date: d, proroge: d !== iso, motif };
}

export interface DelaiCalcule {
  cle: string;
  libelle: string;
  date: string;
  base: string; // explication du calcul
  reference: string; // texte applicable
  proroge?: string; // motif de prorogation
  remarque?: string; // avertissement (ex : échéance un jour non ouvrable sans report automatique)
}

export interface EntreesVente {
  dateCompromis: string;
  datePresentationSRU: string; // première présentation de la lettre de notification (ou remise en main propre)
  joursPret: number; // délai contractuel de la condition suspensive de prêt
  dateReceptionDIA: string; // réception de la DIA par la mairie
  dateSignaturePrevue: string;
}

export const ENTREES_VENTE_DEFAUT: EntreesVente = {
  dateCompromis: '',
  datePresentationSRU: '',
  joursPret: 45,
  dateReceptionDIA: '',
  dateSignaturePrevue: '',
};

export function delaisVente(e: EntreesVente): DelaiCalcule[] {
  const res: DelaiCalcule[] = [];
  if (e.datePresentationSRU) {
    const brut = ajouterJours(e.datePresentationSRU, 10);
    const p = proroger(brut);
    res.push({
      cle: 'sru',
      libelle: "Fin du délai de rétractation de l'acquéreur",
      date: p.date,
      base: `10 jours à compter du lendemain de la première présentation (${fr(e.datePresentationSRU)})`,
      reference: 'Art. L271-1 CCH ; art. 642 CPC',
      proroge: p.proroge ? `fin initiale le ${fr(brut)} (${p.motif}), reportée au jour ouvrable suivant` : undefined,
    });
  }
  if (e.dateCompromis && e.joursPret > 0) {
    res.push({
      cle: 'pret',
      libelle: 'Date limite d\'obtention du prêt (condition suspensive)',
      date: ajouterJours(e.dateCompromis, e.joursPret),
      base: `${e.joursPret} jours après la signature de l'avant-contrat (${fr(e.dateCompromis)}), selon la clause du compromis`,
      reference: 'Art. L313-41 C. conso. (durée minimale d\'un mois)',
    });
  }
  if (e.dateReceptionDIA) {
    res.push({
      cle: 'dia',
      libelle: 'Fin du délai d\'exercice du droit de préemption',
      date: ajouterMois(e.dateReceptionDIA, 2),
      base: `2 mois à compter de la réception de la DIA en mairie (${fr(e.dateReceptionDIA)}), hors suspension pour demande de pièces ou de visite`,
      reference: 'Art. L213-2 C. urb.',
    });
  }
  if (e.dateSignaturePrevue) {
    res.push({
      cle: 'signature',
      libelle: "Date limite de signature de l'acte authentique",
      date: e.dateSignaturePrevue,
      base: 'Date prévue au compromis',
      reference: 'Clause de l\'avant-contrat',
    });
  }
  return res.sort((a, b) => a.date.localeCompare(b.date)).map(signalerNonOuvrable);
}

/** Signale les échéances qui tombent un jour non ouvrable lorsqu'aucun report automatique n'a été appliqué. */
function signalerNonOuvrable(d: DelaiCalcule): DelaiCalcule {
  if (d.proroge || estOuvrable(d.date)) return d;
  const jour = new Date(d.date + 'T00:00:00Z').getUTCDay();
  const quoi = estJourFerie(d.date) ?? (jour === 6 ? 'un samedi' : 'un dimanche');
  return { ...d, remarque: `Tombe ${quoi.startsWith('un') ? quoi : `un jour férié (${quoi})`} : vérifiez si un report s'applique.` };
}

export interface EntreesSuccession {
  dateDeces: string;
  decesEnMetropole: boolean;
}

export const ENTREES_SUCCESSION_DEFAUT: EntreesSuccession = { dateDeces: '', decesEnMetropole: true };

export function delaisSuccession(e: EntreesSuccession): DelaiCalcule[] {
  if (!e.dateDeces) return [];
  const moisDeclaration = e.decesEnMetropole ? 6 : 12;
  return [
    {
      cle: 'reflexion',
      libelle: "Fin du délai de réflexion des héritiers (option successorale)",
      date: ajouterMois(e.dateDeces, 4),
      base: `4 mois après le décès (${fr(e.dateDeces)}) ; un créancier ou un cohéritier peut ensuite sommer l'héritier d'opter`,
      reference: 'Art. 771 C. civ.',
    },
    {
      cle: 'declaration',
      libelle: 'Dépôt de la déclaration de succession et paiement des droits',
      date: ajouterMois(e.dateDeces, moisDeclaration),
      base: `${moisDeclaration} mois après le décès (${e.decesEnMetropole ? 'décès en France métropolitaine' : 'autres cas'}) ; intérêts de retard au-delà`,
      reference: 'Art. 641 CGI',
    },
    {
      cle: 'option10ans',
      libelle: "Prescription de la faculté d'option",
      date: ajouterMois(e.dateDeces, 120),
      base: "10 ans après l'ouverture de la succession",
      reference: 'Art. 780 C. civ.',
    },
  ].map(signalerNonOuvrable);
}

export const fr = (iso: string) =>
  iso ? versDate(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
