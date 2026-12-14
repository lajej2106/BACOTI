// Outils des tests des générateurs : calcul exact indépendant (rationnels), lecture d'un énoncé, nombres en lettres.
// Rien ici ne vient du code de production.

export type NiveauGen = 'cp' | 'cm2' | '3e';
export const NIVEAUX: NiveauGen[] = ['cp', 'cm2', '3e'];
export const INTENSITES = ['normal', 'bouillant', 'feu'] as const;
export const TIRAGES = 200;

// ---------- hasard déterministe (mulberry32) ----------
export function graine(texte: string): () => number {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- rationnels exacts ----------
export interface Rat { n: bigint; d: bigint }
const abs = (a: bigint) => (a < 0n ? -a : a);
function pgcd(a: bigint, b: bigint): bigint { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }
export function rat(n: bigint | number, d: bigint | number = 1n): Rat {
  let N = BigInt(n), D = BigInt(d);
  if (D === 0n) throw new Error('division par zéro');
  if (D < 0n) { N = -N; D = -D; }
  const g = pgcd(N, D) || 1n;
  return { n: N / g, d: D / g };
}
const R0 = rat(0), R1 = rat(1);
export const radd = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const rsub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const rmul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const rdiv = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
export const requ = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const rnum = (a: Rat) => Number(a.n) / Number(a.d);
export const rneg = (a: Rat) => rat(-a.n, a.d);
export function rpow(a: Rat, e: number): Rat {
  if (e < 0) return rdiv(R1, rpow(a, -e));
  let r = R1;
  for (let i = 0; i < e; i++) r = rmul(r, a);
  return r;
}
export const rstr = (a: Rat) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
export const estEntier = (a: Rat) => a.d === 1n;

function isqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x--;
  while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}
function racine(a: Rat): Rat {
  const n = isqrt(a.n), d = isqrt(a.d);
  if (a.n < 0n || n * n !== a.n || d * d !== a.d) throw new Error('racine non exacte');
  return rat(n, d);
}

// ---------- polynômes en une inconnue (x, ?, …) : coefficients par degré ----------
type Poly = Rat[];
const trim = (p: Poly): Poly => { const q = [...p]; while (q.length && q[q.length - 1].n === 0n) q.pop(); return q; };
const cst = (r: Rat): Poly => trim([r]);
const padd = (a: Poly, b: Poly): Poly => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => radd(a[i] ?? R0, b[i] ?? R0)));
const pneg = (a: Poly): Poly => a.map(rneg);
const psub = (a: Poly, b: Poly): Poly => padd(a, pneg(b));
function pmul(a: Poly, b: Poly): Poly {
  const r: Poly = Array.from({ length: a.length + b.length }, () => R0);
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] = radd(r[i + j], rmul(x, y)); }));
  return trim(r);
}
function constante(p: Poly): Rat { if (p.length > 1) throw new Error('inconnue présente'); return p[0] ?? R0; }

// ---------- lecture d'une expression ----------
const SUP: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
const ESP = '[ \\u00a0\\u202f\\u2009]';
const NOMBRE = new RegExp(`^\\d+(?:${ESP}\\d{3})*(?:[,.]\\d+(?:${ESP}\\d+)*)?`);
const ENTIER_FRAC = new RegExp(`^\\d+(?:${ESP}\\d{3})*`);

export function nombreDeTexte(s: string): Rat {
  const t = s.replace(/[    ]/g, '').replace(',', '.');
  const [e, dec = ''] = t.split('.');
  return rat(BigInt(e + dec), 10n ** BigInt(dec.length));
}

type Jeton = { t: 'nb'; v: Rat } | { t: 'op'; v: string } | { t: 'var' };

function jetons(src: string): Jeton[] {
  let s = src.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => `^(${[...m].map((c) => SUP[c]).join('')})`);
  s = s.replace(/[−–]/g, '-').replace(/[×·*]/g, '*').replace(/÷/g, '/').replace(/\.\.\./g, '…');
  const out: Jeton[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    const reste = s.slice(i);
    const m = NOMBRE.exec(reste);
    if (m) {
      let texte = m[0];
      // fraction écrite serrée « p/q » : un seul nombre
      if (/^\d+$/.test(texte) && reste[texte.length] === '/' && /\d/.test(reste[texte.length + 1] ?? '')) {
        const q = ENTIER_FRAC.exec(reste.slice(texte.length + 1))!;
        out.push({ t: 'nb', v: rdiv(nombreDeTexte(texte), nombreDeTexte(q[0])) });
        i += texte.length + 1 + q[0].length;
        continue;
      }
      // « 3,5 4 » ne doit pas arriver ; on ne garde que les groupes de milliers déjà reconnus
      out.push({ t: 'nb', v: nombreDeTexte(texte) });
      i += texte.length;
      continue;
    }
    if (c === 'x' || c === '?' || c === '…' || c === '_') { out.push({ t: 'var' }); i++; while (s[i] === '_') i++; continue; }
    if ('+-*/^()√'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`caractère non reconnu « ${c} » dans « ${src} »`);
  }
  return out;
}

class Lecteur {
  private p = 0;
  constructor(private j: Jeton[]) {}
  private est(v: string) { const x = this.j[this.p]; return x?.t === 'op' && x.v === v; }
  expr(): Poly {
    let a = this.terme();
    while (this.est('+') || this.est('-')) {
      const op = (this.j[this.p++] as { v: string }).v;
      const b = this.terme();
      a = op === '+' ? padd(a, b) : psub(a, b);
    }
    return a;
  }
  private terme(): Poly {
    let a = this.unaire();
    for (;;) {
      if (this.est('*')) { this.p++; a = pmul(a, this.unaire()); }
      else if (this.est('/')) { this.p++; a = pmul(a, cst(rdiv(R1, constante(this.unaire())))); }
      else {
        const x = this.j[this.p];
        if (x && (x.t === 'var' || (x.t === 'op' && (x.v === '(' || x.v === '√')))) a = pmul(a, this.puissance()); // 3x, 2(…)
        else return a;
      }
    }
  }
  private unaire(): Poly {
    if (this.est('-')) { this.p++; return pneg(this.unaire()); }
    if (this.est('+')) { this.p++; return this.unaire(); }
    return this.puissance();
  }
  private puissance(): Poly {
    const base = this.atome();
    if (this.est('^')) {
      this.p++;
      const e = constante(this.atome());
      if (!estEntier(e)) throw new Error('exposant non entier');
      const n = Number(e.n);
      if (base.length <= 1) return cst(rpow(base[0] ?? R0, n));
      if (n < 0) throw new Error('exposant négatif sur une inconnue');
      let r = cst(R1);
      for (let k = 0; k < n; k++) r = pmul(r, base);
      return r;
    }
    return base;
  }
  private atome(): Poly {
    const x = this.j[this.p++];
    if (!x) throw new Error('expression incomplète');
    if (x.t === 'nb') return cst(x.v);
    if (x.t === 'var') return [R0, R1];
    if (x.v === '(') { const e = this.expr(); if (!this.est(')')) throw new Error('parenthèse'); this.p++; return e; }
    if (x.v === '√') return cst(racine(constante(this.atome())));
    throw new Error(`opérateur inattendu ${x.v}`);
  }
  fini() { return this.p === this.j.length; }
}

export function polynome(texte: string): Poly {
  const l = new Lecteur(jetons(texte));
  const p = l.expr();
  if (!l.fini()) throw new Error(`expression mal formée : ${texte}`);
  return p;
}

/** Valeur d'une expression sans inconnue ; null si elle n'est pas lisible. */
export function valeur(texte: string): Rat | null {
  try { return constante(polynome(texte)); } catch { return null; }
}

/** Valeur d'une réponse affichée : « 6,50 € », « x = −4 », « 2,4 × 10⁴ », « −3/2 »… */
export function valeurReponse(texte: string): Rat | null {
  const t = texte.trim().replace(/^x\s*=\s*/i, '').replace(/\s*(€|%|km\/h|km|min|g)$/, '');
  return valeur(t);
}

const OPERANDE = `(?:\\d+(?:${ESP}\\d{3})*(?:[,.]\\d+)?|\\?|…)`;
const MOTS_FRAC: Record<string, number> = { moitié: 2, tiers: 3, quart: 4, cinquième: 5, dixième: 10 };

/** Réécrit les phrases (« le double de 7 », « les 3/4 de 20 », « 25 % de 600 ») en calcul. */
function enCalcul(brut: string): string {
  const MOTS = "(?: [\\p{L}'’]+)*"; // « 20 bonbons » : l'objet qui suit la quantité
  let t = brut.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/Réponds en [^.?]*[.?]?/gi, '').trim();
  t = t.replace(new RegExp(`(?:l[ea] )?double de (${OPERANDE})`, 'giu'), '2×($1)');
  t = t.replace(new RegExp(`(?:l[ea] )?(moitié|tiers|quart|cinquième|dixième) de (${OPERANDE})${MOTS}`, 'giu'), (_m, mot: string, o: string) => `(${o})÷${MOTS_FRAC[mot.toLowerCase()]}`);
  t = t.replace(new RegExp(`les (\\d+/\\d+) de (${OPERANDE})${MOTS}`, 'giu'), '($1)×($2)');
  t = t.replace(new RegExp(`(\\d+(?:[,.]\\d+)?) ?% de (${OPERANDE})${MOTS}`, 'giu'), '(($1)÷100)×($2)');
  return t;
}

/** Calcule la valeur cherchée d'un énoncé de calcul (« 4 + ? = 12 », « Le double de 7 = ? », « Calcule : 5 + 3 × (−4) »). */
export function calculerEnonce(brut: string): Rat | null {
  try {
    let t = enCalcul(brut);
    const pour = /pour x\s*=\s*([−-]?\d+(?:[,.]\d+)?)/.exec(t);
    let sub: Rat | null = null;
    if (pour) { sub = nombreDeTexte(pour[1].replace('−', '').replace('-', '')); if (/[−-]/.test(pour[1])) sub = rneg(sub); t = t.slice(0, pour.index); }
    if (t.includes(':')) t = t.slice(t.lastIndexOf(':') + 1);
    t = t.replace(/(?<![\p{L}])(Calcule|Résous|Quel|Quelle|est|Combien|font|fait|vaut|Écris|Complète|donne|sous forme décimale|sous forme de fraction irréductible|le|la|les|de|du)(?![\p{L}])/giu, ' ');
    t = t.replace(/\s(?:kg|g|m|L|€)\s*(?=\??\s*\.?$)/, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, '').trim();
    if (!t.includes('=')) t = t.replace(/\?\s*$/, '').trim();
    if (/\p{L}/u.test(t.replace(/x/g, ""))) return null;
    if (sub) { const p = polynome(t); return p.reduceRight((acc, c) => radd(rmul(acc, sub!), c), R0); }
    if (t.includes('=')) {
      const [g, d, ...reste] = t.split('=');
      if (reste.length) return null;
      const p = psub(polynome(g), polynome(d));
      if (p.length === 2) return rdiv(rneg(p[0]), p[1]);
      return null;
    }
    return constante(polynome(t));
  } catch { return null; }
}

/** Tous les nombres (en valeur exacte) d'un texte, dans l'ordre. */
export function nombresDe(texte: string): Rat[] {
  const re = new RegExp(`\\d+(?:${ESP}\\d{3})*(?:[,.]\\d+(?:${ESP}\\d+)*)?`, 'g');
  return [...texte.matchAll(re)].map((m) => nombreDeTexte(m[0]));
}

/** Entiers lus tels qu'écrits (groupes de milliers acceptés), pour comparer à la consigne orale. */
export function entiersDe(texte: string): number[] {
  return [...texte.matchAll(/\d{1,3}(?:[   ]\d{3})+|\d+/g)].map((m) => Number(m[0].replace(/\D/g, '')));
}

// ---------- nombres en lettres, orthographe rectifiée de 1990 (0 à 1 000) ----------
const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
function deuxChiffres(n: number, final: boolean): string {
  if (n <= 16) return UNITES[n];
  if (n < 20) return `dix-${UNITES[n - 10]}`;
  if (n < 70) {
    const d = Math.floor(n / 10), u = n % 10;
    if (u === 0) return DIZAINES[d];
    return u === 1 ? `${DIZAINES[d]}-et-un` : `${DIZAINES[d]}-${UNITES[u]}`;
  }
  if (n < 80) return n === 71 ? 'soixante-et-onze' : `soixante-${deuxChiffres(n - 60, final)}`;
  if (n === 80) return final ? 'quatre-vingts' : 'quatre-vingt';
  return `quatre-vingt-${deuxChiffres(n - 80, final)}`;
}
export function enLettres(n: number): string {
  if (n === 1000) return 'mille';
  if (n < 100) return deuxChiffres(n, true);
  const c = Math.floor(n / 100), reste = n % 100;
  const cent = c === 1 ? 'cent' : `${UNITES[c]}-cent${reste === 0 ? 's' : ''}`;
  return reste === 0 ? cent : `${cent}-${deuxChiffres(reste, true)}`;
}

// ---------- clavier ----------
const TOUCHES: Record<string, RegExp> = {
  chiffres: /^[0-9,\-]*$/,
  calcul: /^[0-9,\-/x=]*$/,
  lettres: /^[a-zàâçéèêëîïôùûüÿœæ'\- ]*$/i,
};
export function tapable(reponse: string, clavier: string): boolean {
  return (TOUCHES[clavier] ?? /^$/).test(reponse);
}
