import { arrondi } from './bareme';
import { tauxUsufruit } from './succession';

/**
 * Viager : méthode actuarielle simplifiée (annuités certaines sur l'espérance de vie).
 * Les professionnels du viager utilisent des tables de mortalité et des barèmes qui varient :
 * le résultat est un ordre de grandeur, à confronter à une évaluation spécialisée.
 */

/** Valeur actuelle de 1 € versé chaque année pendant n années, au taux t (en %). */
export function facteurAnnuite(n: number, tauxPct: number): number {
  if (n <= 0) return 0;
  const t = tauxPct / 100;
  return t === 0 ? n : (1 - (1 + t) ** -n) / t;
}

/** Fraction imposable de la rente viagère à titre onéreux selon l'âge à l'entrée en jouissance (art. 158-6 CGI). */
export function fractionImposableRente(age: number): number {
  if (age < 50) return 70;
  if (age < 60) return 50;
  if (age < 70) return 40;
  return 30;
}

export interface ParamsViager {
  valeurLibre: number;
  occupe: boolean;
  loyerMensuel: number; // valeur locative mensuelle estimée du bien
  esperanceVie: number; // en années, d'après les tables INSEE
  tauxActualisation: number; // en %
  bouquet: number;
  ageCredirentier: number;
}

export function calculerViager(p: ParamsViager) {
  const a = facteurAnnuite(p.esperanceVie, p.tauxActualisation);
  const droitUsage = p.occupe ? 12 * p.loyerMensuel * a : 0;
  const valeurOccupee = Math.max(0, p.valeurLibre - droitUsage);
  const capitalRente = Math.max(0, valeurOccupee - p.bouquet);
  const renteAnnuelle = a > 0 ? capitalRente / a : 0;
  // Valeur fiscale du droit d'usage et d'habitation : 60 % de la valeur de l'usufruit (art. 669 II CGI)
  const duhFiscal = p.occupe ? (p.valeurLibre * tauxUsufruit(p.ageCredirentier) * 0.6) / 100 : 0;
  return {
    facteur: arrondi(a, 4),
    droitUsage: arrondi(droitUsage),
    decote: p.valeurLibre ? arrondi((droitUsage / p.valeurLibre) * 100, 1) : 0,
    valeurOccupee: arrondi(valeurOccupee),
    capitalRente: arrondi(capitalRente),
    renteAnnuelle: arrondi(renteAnnuelle),
    renteMensuelle: arrondi(renteAnnuelle / 12),
    fractionImposable: fractionImposableRente(p.ageCredirentier),
    duhFiscal: arrondi(duhFiscal),
    valeurOccupeeFiscale: arrondi(p.valeurLibre - duhFiscal),
  };
}
