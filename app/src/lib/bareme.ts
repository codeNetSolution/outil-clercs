/** Une tranche de barème : s'applique jusqu'à `jusqua` (Infinity pour la dernière). */
export interface Tranche {
  jusqua: number;
  taux: number; // en % (ex : 3.87 pour 3,87 %)
}

export interface LigneTranche {
  de: number;
  a: number;
  base: number;
  taux: number;
  montant: number;
}

/** Applique un barème progressif par tranches et renvoie le détail. */
export function appliquerBareme(montant: number, tranches: Tranche[]): { total: number; detail: LigneTranche[] } {
  const detail: LigneTranche[] = [];
  let bas = 0;
  let total = 0;
  for (const t of tranches) {
    if (montant <= bas) break;
    const haut = Math.min(montant, t.jusqua);
    const base = haut - bas;
    const m = (base * t.taux) / 100;
    detail.push({ de: bas, a: t.jusqua, base, taux: t.taux, montant: m });
    total += m;
    bas = t.jusqua;
  }
  return { total, detail };
}

export const arrondi = (n: number, dec = 2) => Math.round(n * 10 ** dec) / 10 ** dec;

export const euros = (n: number) =>
  n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });

export const pct = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} %`;
