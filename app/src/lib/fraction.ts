/** Fraction exacte (les quotes-parts successorales s'expriment en fractions : 1/4, 3/8…). */
export class Fraction {
  readonly n: number;
  readonly d: number;

  constructor(n: number, d = 1) {
    if (d === 0) throw new Error('Dénominateur nul');
    const s = d < 0 ? -1 : 1;
    const g = pgcd(Math.abs(n), Math.abs(d)) || 1;
    this.n = (s * n) / g;
    this.d = Math.abs(d) / g;
  }

  static zero = new Fraction(0);
  static un = new Fraction(1);

  plus(f: Fraction) { return new Fraction(this.n * f.d + f.n * this.d, this.d * f.d); }
  moins(f: Fraction) { return new Fraction(this.n * f.d - f.n * this.d, this.d * f.d); }
  fois(f: Fraction | number) { const g = typeof f === 'number' ? new Fraction(f) : f; return new Fraction(this.n * g.n, this.d * g.d); }
  div(k: number) { return new Fraction(this.n, this.d * k); }
  get valeur() { return this.n / this.d; }
  get nul() { return this.n === 0; }
  toString() { return this.n === 0 ? '0' : this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
}

function pgcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}
