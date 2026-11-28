/**
 * Taux de la taxe départementale (droits de mutation à titre onéreux) par département.
 *
 * Source officielle : DGFiP, « Droits d'enregistrement et taxe de publicité foncière : taux,
 * abattements de base et réductions de taux applicables au 1er juin 2026 »
 * https://www.impots.gouv.fr/sites/default/files/media/1_metier/3_partenaire/notaires/dmto/dmto_2026-06.pdf
 *
 * - `taux`  : taux applicable hors primo-accédant (II de l'art. 116 de la loi n° 2025-127, ou art. 1594 D CGI
 *             quand le département n'a pas voté de relèvement).
 * - `tauxPrimo` : taux de l'art. 1594 D du CGI, applicable aux primo-accédants (résidence principale).
 * - `note`  : particularité signalée dans le tableau officiel, non intégrée au calcul automatique.
 *
 * ⚠️ À mettre à jour à chaque nouvelle publication de la DGFiP.
 */
export const SOURCE_DMTO = {
  libelle: 'Tableau DGFiP des taux applicables au 1er juin 2026',
  url: 'https://www.impots.gouv.fr/sites/default/files/media/1_metier/3_partenaire/notaires/dmto/dmto_2026-06.pdf',
  applicableAu: '1er juin 2026',
};

export interface Departement {
  code: string;
  nom: string;
  taux: number;
  tauxPrimo: number;
  note?: string;
}

const d5 = (code: string, nom: string, note?: string): Departement => ({ code, nom, taux: 5, tauxPrimo: 4.5, note });
const d45 = (code: string, nom: string, note?: string): Departement => ({ code, nom, taux: 4.5, tauxPrimo: 4.5, note });

export const DEPARTEMENTS: Departement[] = [
  d5('01', 'Ain'),
  d5('02', 'Aisne'),
  d5('03', 'Allier'),
  d5('04', 'Alpes-de-Haute-Provence'),
  d45('05', 'Hautes-Alpes'),
  d45('06', 'Alpes-Maritimes'),
  d45('07', 'Ardèche'),
  d5('08', 'Ardennes'),
  d5('09', 'Ariège'),
  d5('10', 'Aube'),
  d5('11', 'Aude'),
  d5('12', 'Aveyron'),
  d5('13', 'Bouches-du-Rhône'),
  d5('14', 'Calvados', "Le tableau officiel mentionne un abattement de 46 000 € pour certains immeubles d'habitation (art. 1594 F ter CGI) : à vérifier, non intégré au calcul."),
  d5('15', 'Cantal'),
  d45('16', 'Charente'),
  d5('17', 'Charente-Maritime'),
  d5('18', 'Cher'),
  d5('19', 'Corrèze'),
  d5('2A', 'Corse-du-Sud (Collectivité de Corse)'),
  d5('2B', 'Haute-Corse (Collectivité de Corse)'),
  d5('21', "Côte-d'Or"),
  d5('22', "Côtes-d'Armor"),
  d5('23', 'Creuse'),
  d5('24', 'Dordogne'),
  d5('25', 'Doubs'),
  d45('26', 'Drôme'),
  d5('27', 'Eure'),
  d5('28', 'Eure-et-Loir'),
  d5('29', 'Finistère'),
  d5('30', 'Gard'),
  d5('31', 'Haute-Garonne'),
  d5('32', 'Gers'),
  d5('33', 'Gironde'),
  d5('34', 'Hérault'),
  d5('35', 'Ille-et-Vilaine'),
  { code: '36', nom: 'Indre', taux: 3.8, tauxPrimo: 3.8 },
  d5('37', 'Indre-et-Loire'),
  d5('38', 'Isère'),
  d5('39', 'Jura'),
  d5('40', 'Landes'),
  d5('41', 'Loir-et-Cher'),
  d5('42', 'Loire'),
  d5('43', 'Haute-Loire'),
  d5('44', 'Loire-Atlantique'),
  d5('45', 'Loiret'),
  d5('46', 'Lot'),
  d5('47', 'Lot-et-Garonne'),
  d45('48', 'Lozère'),
  d5('49', 'Maine-et-Loire'),
  d5('50', 'Manche'),
  d5('51', 'Marne'),
  d5('52', 'Haute-Marne'),
  d5('53', 'Mayenne'),
  d5('54', 'Meurthe-et-Moselle'),
  d5('55', 'Meuse'),
  d5('56', 'Morbihan'),
  d5('57', 'Moselle'),
  d5('58', 'Nièvre'),
  d5('59', 'Nord'),
  d45('60', 'Oise'),
  d5('61', 'Orne'),
  d5('62', 'Pas-de-Calais'),
  d5('63', 'Puy-de-Dôme'),
  d5('64', 'Pyrénées-Atlantiques'),
  d45('65', 'Hautes-Pyrénées', 'Le tableau officiel mentionne un taux réduit de 3,80 % pour certains cas particuliers (ventes par lots ou première propriété) : à vérifier, non intégré au calcul.'),
  d5('66', 'Pyrénées-Orientales'),
  d5('67', "Bas-Rhin (Collectivité européenne d'Alsace)"),
  d5('68', "Haut-Rhin (Collectivité européenne d'Alsace)"),
  d5('69M', 'Métropole de Lyon'),
  d5('69', 'Rhône (hors métropole de Lyon)'),
  d5('70', 'Haute-Saône'),
  d45('71', 'Saône-et-Loire'),
  d5('72', 'Sarthe'),
  d5('73', 'Savoie', 'Le tableau officiel mentionne un taux réduit de 4,00 % pour certains cas particuliers (ventes par lots ou première propriété) : à vérifier, non intégré au calcul.'),
  d5('74', 'Haute-Savoie'),
  d5('75', 'Paris'),
  d5('76', 'Seine-Maritime'),
  d5('77', 'Seine-et-Marne'),
  d5('78', 'Yvelines'),
  d5('79', 'Deux-Sèvres'),
  d5('80', 'Somme'),
  d5('81', 'Tarn'),
  d5('82', 'Tarn-et-Garonne'),
  d5('83', 'Var'),
  d5('84', 'Vaucluse'),
  d5('85', 'Vendée'),
  d5('86', 'Vienne'),
  d5('87', 'Haute-Vienne'),
  d5('88', 'Vosges'),
  d5('89', 'Yonne'),
  d5('90', 'Territoire de Belfort'),
  d5('91', 'Essonne'),
  d5('92', 'Hauts-de-Seine'),
  d5('93', 'Seine-Saint-Denis'),
  d5('94', 'Val-de-Marne'),
  d5('95', "Val-d'Oise"),
  d45('971', 'Guadeloupe', 'Taxe communale réduite ou supprimée à Lamentin (délibération municipale) : à vérifier.'),
  d5('972', 'Martinique'),
  d5('973', 'Guyane'),
  d5('974', 'La Réunion'),
  d45('976', 'Mayotte', 'Taxe communale réduite ou supprimée à Tsingoni (délibération municipale) : à vérifier.'),
];

export const trouverDepartement = (code: string) => DEPARTEMENTS.find((d) => d.code === code);

/**
 * Déduit le département d'un texte contenant un code postal (ex : « 69008 Lyon »).
 * Renvoie undefined si aucun code postal n'est trouvé ou si le cas est ambigu
 * (Rhône hors Lyon / Métropole de Lyon, Corse aux limites).
 */
export function departementDepuisCodePostal(texte: string): string | undefined {
  const m = texte.match(/\b(\d{5})\b/);
  if (!m) return undefined;
  const cp = m[1];
  if (cp.startsWith('97')) return trouverDepartement(cp.slice(0, 3))?.code;
  if (cp.startsWith('20')) return parseInt(cp, 10) < 20200 ? '2A' : '2B';
  if (cp.startsWith('6900')) return '69M'; // Lyon intra-muros (69001 à 69009)
  if (cp.startsWith('69')) return undefined; // Rhône ou Métropole : à choisir
  return trouverDepartement(cp.slice(0, 2))?.code;
}
