// Générateurs d'échauffement de la 3e (automatismes du brevet), décrits dans 10-echauffement-3e.md.
// Les calculs se font en entiers ou en fractions exactes ; les décimaux sont des entiers exprimés en 10^-k.
import type { Exercice } from '../banque';
import {
  MOINS, chance, choisirChoix, cleValeur, decimal, decimalExact, ecritures, ecrituresDe, ecrituresEuros, entre, frac,
  fracDiv, fracFois, fracMoins, fracPlus, clavierCollege, maj, melanger, parmi, pgcd, qcm, repeter, saisie, tirerTel, texteFrac,
  type Catalogue, type Champs, type Frac, type Hasard, type Origine,
} from './commun';

const PERSONNAGES = ['Bacoti', '{prenom}'];
const consigne = 'Réponds.';

/** Attendu, source et étiquette de notion (Feu : notion de 2de, sauf défi sans notion nouvelle). */
function reperes(o: Origine, attendu: string, sousPartie: string, defi = false) {
  if (o.intensite === 'feu' && !defi) {
    return { attendu, source: `Programme de mathématiques de 2de (BO n° 14 du 02/04/2026), ${sousPartie}`, notion: '2de' };
  }
  const base = `Programme de mathématiques du cycle 4 (BO n° 31 du 30/07/2020), 3e, ${sousPartie}`;
  return { attendu, source: `${base} ; attendus de fin de 3e (eduscol, 2019)` };
}

// ---------- Écriture des nombres ----------

const nb = (n: number) => decimal(n, 0, 10_000);
const nb1000 = (n: number) => decimal(n, 0, 1000);
/** Nombre entier signé ; entre parenthèses s'il est négatif (après un signe d'opération). */
const par = (n: number) => (n < 0 ? `(${nb(n)})` : nb(n));
const sg = (n: number) => (n < 0 ? MOINS : '+');
const parFrac = (f: Frac) => (f.p < 0 ? `(${texteFrac(f)})` : texteFrac(f));
const SUPERIEURS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/** Exposant en caractères Unicode (« ⁻³ »). */
const sup = (n: number) => `${n < 0 ? '⁻' : ''}${[...String(Math.abs(n))].map((c) => SUPERIEURS[Number(c)]).join('')}`;
const dix = (n: number) => `10${sup(n)}`;
/** Écriture décimale de 10^n, avec espaces des milliers et décimales groupées par 3 (« 0,000 1 »). */
const dixDecimal = (n: number) => (n >= 0 ? decimal(10 ** n, 0, 1000) : decimal(1, -n, 1000, true));
/** `ax` pour l'énoncé : « x », « −x », « 3x », « −4x ». */
const monome = (a: number) => (a === 1 ? 'x' : a === -1 ? `${MOINS}x` : `${nb(a)}x`);
const euros = (centimes: number) => (centimes % 100 === 0 ? String(centimes / 100) : `${Math.floor(centimes / 100)},${String(centimes % 100).padStart(2, '0')}`);
/** `p/q` suivi de sa forme irréductible si elle est différente (« 4/8 = 1/2 »). */
const egal = (p: number, q: number) => {
  const f = frac(p, q);
  const brut = `${p < 0 ? MOINS : ''}${Math.abs(p)}/${q}`;
  return texteFrac(f) === brut ? brut : `${brut} = ${texteFrac(f)}`;
};

/** Tire un entier non nul de `min` à `max`. */
function entierNonNul(h: Hasard, min: number, max: number): number {
  return tirerTel(() => { const v = entre(h, min, max); return v === 0 ? null : v; });
}

// ---------- Réponses acceptées ----------

/** [E], [E−] : « n », « −n », « -n » ; espace des milliers à partir de 10 000. */
const ecrituresEntier = (n: number) => ecritures(nb(n), 10_000);

/** [F] : fraction irréductible (ou entier) ; [F+D] : plus la valeur décimale exacte quand elle existe. */
function ecrituresFraction(f: Frac, avecDecimal = false): string[] {
  if (f.q === 1) return ecrituresEntier(f.p);
  const base = texteFrac(f);
  const decimale = avecDecimal ? decimalExact(f) : null;
  return [...new Set([base, base.replace(MOINS, '-'), ...(decimale ? ecritures(decimale, 10_000) : [])])];
}

/** [X] : « e », « x=e », « x = e », « x =e », « x= e » pour chaque écriture e. */
const ecrituresX = (valeurs: string[]) => [...new Set(valeurs.flatMap((e) => [e, `x=${e}`, `x = ${e}`, `x =${e}`, `x= ${e}`]))];

const saisie3e = (o: Origine, c: Champs, reponse: string, acceptees: string[]) =>
  saisie(o, c, reponse, acceptees, clavierCollege(reponse));

function qcm3e(h: Hasard, o: Origine, c: Champs, bonne: string, candidats: string[], secours: string[] = []): Exercice {
  return qcm(o, c, bonne, melanger(h, choisirChoix(bonne, candidats, secours, cleValeur)));
}

// ---------- Normal ----------

function rel(h: Hasard, o: Origine): Exercice {
  const { a, b, op } = tirerTel(() => {
    const op = parmi(h, ['+', MOINS, '×']);
    const limite = op === '×' ? 12 : 20;
    const a = entre(h, -limite, limite);
    const b = entre(h, -limite, limite);
    if (a === 0 || b === 0 || (a > 0 && b > 0)) return null;
    return op === '×' && (Math.abs(a) === 1 || Math.abs(b) === 1) ? null : { a, b, op };
  });
  const r = op === '+' ? a + b : op === MOINS ? a - b : a * b;
  let etape: string;
  if (op === '×') {
    etape = `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(r)}, ${a * b > 0 ? 'signes identiques, produit positif' : 'signes contraires, produit négatif'}`;
  } else if (op === '+') {
    etape = a < 0 && b < 0 ? `${MOINS}(${Math.abs(a)} + ${Math.abs(b)})` : a < 0 ? `${b} ${MOINS} ${Math.abs(a)}` : `${a} ${MOINS} ${Math.abs(b)}`;
  } else {
    etape = b < 0 ? `${nb(a)} + ${Math.abs(b)}` : `${MOINS}(${Math.abs(a)} + ${b})`;
  }
  const calcul = `${nb(a)} ${op} ${par(b)}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-37', 'Calcul avec les nombres relatifs'), valeurs: [a, op, b], consigne, enonce: `Calcule : ${calcul}`,
    indice: op === '×' ? (a * b < 0 ? 'Deux signes contraires donnent un produit négatif.' : 'Deux signes identiques donnent un produit positif.')
      : 'Soustraire un nombre, c\'est ajouter son opposé.',
    explication: op === '×' ? `${calcul} : ${etape} : ${nb(r)}.` : `${calcul} = ${etape} = ${nb(r)}.`, verification: `${calcul} = ${nb(r)}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

function prio(h: Hasard, o: Origine): Exercice {
  const { forme, a, b, c: k } = tirerTel(() => {
    const forme = entre(h, 0, 2);
    const [a, b, c] = [entierNonNul(h, -10, 10), entierNonNul(h, -10, 10), entierNonNul(h, -10, 10)];
    if (Math.abs(b) === 1 || Math.abs(c) === 1 || (forme === 2 && a + b === 0)) return null;
    const r = forme === 0 ? a + b * c : forme === 1 ? a - b * c : (a + b) * c;
    return r < -200 || r > 200 ? null : { forme, a, b, c };
  });
  const r = forme === 0 ? a + b * k : forme === 1 ? a - b * k : (a + b) * k;
  const signe = forme === 1 ? MOINS : '+';
  const calcul = forme === 2 ? `(${nb(a)} + ${par(b)}) × ${par(k)}` : `${nb(a)} ${signe} ${par(b)} × ${par(k)}`;
  let explication: string;
  if (forme === 2) explication = `On calcule d'abord la parenthèse : ${nb(a)} + ${par(b)} = ${nb(a + b)}, puis ${nb(a + b)} × ${par(k)} = ${nb(r)}.`;
  else explication = `On calcule d'abord ${nb(b)} × ${par(k)} = ${nb(b * k)}, puis ${nb(a)} ${signe} ${par(b * k)} = ${nb(r)}.`;
  const c: Champs = {
    ...reperes(o, '3E-MA-37', 'Priorités opératoires'), valeurs: [forme, a, b, k], consigne, enonce: `Calcule : ${calcul}`,
    indice: 'La multiplication passe avant l\'addition, sauf s\'il y a des parenthèses.', explication, verification: `${calcul} = ${nb(r)}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

function frSimp(h: Hasard, o: Origine): Exercice {
  const { p, q, k } = tirerTel(() => {
    const q = entre(h, 2, 12);
    const p = entre(h, 1, 20);
    const k = entre(h, 2, 15);
    return pgcd(p, q) === 1 && p !== q && k * p <= 150 && k * q <= 150 ? { p, q, k } : null;
  });
  const [n, d] = [k * p, k * q];
  const c: Champs = {
    ...reperes(o, '3E-MA-06', 'Fractions'), valeurs: [n, d], consigne, enonce: `Écris ${n}/${d} sous forme de fraction irréductible.`,
    indice: 'Cherche un diviseur commun au numérateur et au dénominateur (critères de divisibilité par 2, 3, 5, 9).',
    explication: `${n} = ${k} × ${p} et ${d} = ${k} × ${q} : on divise les deux par ${k}, ${n}/${d} = ${p}/${q}.`, verification: `${n} ÷ ${k} = ${p} et ${d} ÷ ${k} = ${q}`,
  };
  return saisie3e(o, c, `${p}/${q}`, [`${p}/${q}`]);
}

/** Fraction propre ou impropre de dénominateur b, irréductible, de numérateur 1 à `max`. */
const numerateurPremier = (h: Hasard, b: number, max: number) =>
  tirerTel(() => { const a = entre(h, 1, max); return pgcd(a, b) === 1 ? a : null; });

function frCalc(h: Hasard, o: Origine): Exercice {
  const { a, c: k, b, plus } = tirerTel(() => {
    const b = entre(h, 2, 10);
    const a = numerateurPremier(h, b, 2 * b - 1);
    const c = numerateurPremier(h, b, 2 * b - 1);
    const plus = chance(h);
    return plus || a !== c ? { a, c, b, plus } : null;
  });
  const signe = plus ? '+' : MOINS;
  const num = plus ? a + k : a - k;
  const f = frac(num, b);
  const calcul = `${a}/${b} ${signe} ${k}/${b}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-02', 'Fractions'), valeurs: [a, signe, k, b], consigne, enonce: `Calcule et donne le résultat sous forme irréductible : ${calcul}`,
    indice: 'Même dénominateur : on ajoute (ou on soustrait) les numérateurs, le dénominateur ne change pas.',
    explication: `${calcul} = ${egal(num, b)}. On n'additionne pas les dénominateurs.`,
    verification: `${calcul} = ${texteFrac(f)}`,
  };
  return saisie3e(o, c, texteFrac(f), ecrituresFraction(f));
}

const FRACTIONS_SIMPLES: [number, number][] = [[1, 2], [1, 4], [3, 4], [3, 2], [4, 2], [5, 2], [1, 10], [100, 100], [7, 1]];
const NOMS_FRACTIONS: Record<number, string> = { 2: 'la moitié', 3: 'le tiers', 4: 'le quart' };

function frNb(h: Hasard, o: Origine): Exercice {
  if (chance(h)) {
    const [p, q] = parmi(h, FRACTIONS_SIMPLES);
    const d = decimal((p * 1000) / q, 3, 10_000);
    const c: Champs = {
      ...reperes(o, '3E-MA-37', 'Fractions'), valeurs: ['A', p, q], consigne, enonce: `Écris ${p}/${q} sous forme décimale.`,
      indice: `${p}/${q}, c'est ${p} divisé par ${q}.`, explication: `${p} ÷ ${q} = ${d}.`, verification: `${p} ÷ ${q} = ${d}`,
    };
    return saisie3e(o, c, d, ecritures(d, 10_000));
  }
  const { a, b, n } = tirerTel(() => {
    const b = parmi(h, [2, 3, 4]);
    const a = entre(h, 1, b - 1);
    const n = b * entre(h, 3, 15);
    return pgcd(a, b) === 1 && n >= 12 && n <= 60 ? { a, b, n } : null;
  });
  const u = n / b;
  const r = u * a;
  const c: Champs = {
    ...reperes(o, '3E-MA-37', 'Fractions'), valeurs: ['B', a, b, n], consigne,
    enonce: a === 1 ? `Calcule ${NOMS_FRACTIONS[b]} de ${n}.` : `Calcule les ${a}/${b} de ${n}.`,
    indice: `Divise d'abord ${n} par ${b}.`, explication: a === 1 ? `${n} ÷ ${b} = ${u}.` : `${n} ÷ ${b} = ${u}, puis ${u} × ${a} = ${r}.`,
    verification: `${n} ÷ ${b} × ${a} = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

function puiss(h: Hasard, o: Origine): Exercice {
  if (chance(h)) {
    const n = tirerTel(() => { const v = entre(h, -6, 6); return v === 0 || v === 1 ? null : v; });
    const r = dixDecimal(n);
    const c: Champs = {
      ...reperes(o, '3E-MA-01', 'Puissances'), valeurs: ['A', n], consigne, enonce: `Quelle est l'écriture décimale de ${dix(n)} ?`,
      indice: '10⁻ⁿ, c\'est 1 divisé par 10ⁿ.',
      explication: n < 0 ? `${dix(n)} = 1/${dixDecimal(-n)} = ${r}.` : `${dix(n)} = ${repeter(n, 10, ' × ')} = ${r}.`,
      verification: `${dix(n)} = ${r}`,
    };
    const candidats = [n < 0 ? `${MOINS}${dixDecimal(-n)}` : dixDecimal(-n), dixDecimal(n - 1), nb1000(10 * n)];
    return qcm3e(h, o, c, r, candidats, [dixDecimal(n + 1), dixDecimal(-n - 1)]);
  }
  const { a, n } = tirerTel(() => {
    const a = parmi(h, [2, 3, 4, 5, -2, -3]);
    const n = a === 2 ? parmi(h, [2, 3, 4, 5]) : parmi(h, [2, 3]);
    return a ** n === a * n ? null : { a, n };
  });
  const base = a < 0 ? `(${nb(a)})` : String(a);
  const r = a ** n;
  const candidats = [a * n, a ** (n - 1), a > 0 ? n ** a : -r].map(nb1000);
  const c: Champs = {
    ...reperes(o, '3E-MA-01', 'Puissances'), valeurs: ['B', a, n], consigne, enonce: `Combien vaut ${base}${sup(n)} ?`,
    indice: `${base}${sup(n)}, c'est ${nb(a)} multiplié ${n} fois par lui-même.`,
    explication: `${base}${sup(n)} = ${repeter(n, base, ' × ')} = ${nb1000(r)}.`, verification: `${base}${sup(n)} = ${nb1000(r)}`,
  };
  return qcm3e(h, o, c, nb1000(r), candidats, [nb1000(r + 1), nb1000(r - 1)]);
}

function rac(h: Hasard, o: Origine): Exercice {
  const n = entre(h, 2, 12);
  const c: Champs = {
    ...reperes(o, '3E-MA-37', 'Racines carrées'), valeurs: [n], consigne, enonce: `Combien vaut √${n * n} ?`,
    indice: `Quel nombre positif, multiplié par lui-même, donne ${n * n} ?`, explication: `${n} × ${n} = ${n * n}, donc √${n * n} = ${n}.`,
    verification: `${n} × ${n} = ${n * n}`,
  };
  return saisie3e(o, c, String(n), ecrituresEntier(n));
}

const INDICE_POURCENTAGE: Record<number, string> = {
  100: '100 %, c\'est le tout.', 50: '50 %, c\'est la moitié.', 25: '25 %, c\'est le quart.', 10: '10 %, c\'est le dixième.', 1: '1 %, c\'est le centième.',
};

function pourc(h: Hasard, o: Origine): Exercice {
  if (chance(h)) {
    const x = parmi(h, [100, 50, 25, 10, 1]);
    const y = 100 * entre(h, 1, 10);
    const r = (x * y) / 100;
    const c: Champs = {
      ...reperes(o, '3E-MA-37', 'Pourcentages'), valeurs: ['A', x, y], consigne, enonce: `Combien font ${x} % de ${y} ?`,
      indice: INDICE_POURCENTAGE[x], explication: `${x} % de ${y} = ${y} × ${x} ÷ 100 = ${r}.`, verification: `${y} × ${x} ÷ 100 = ${r}`,
    };
    return saisie3e(o, c, nb(r), ecrituresEntier(r));
  }
  const hausse = chance(h);
  const t = parmi(h, [10, 20, 25, 50]);
  const pas = t === 25 ? 4 : t === 50 ? 2 : 10;
  const p = pas * entre(h, Math.ceil(20 / pas), Math.floor(200 / pas));
  const v = (p * t) / 100;
  const r = hausse ? p + v : p - v;
  const coefficient = decimal(100 + (hausse ? t : -t), 2);
  const c: Champs = {
    ...reperes(o, '3E-MA-20', 'Pourcentages'), valeurs: ['B', hausse ? 'h' : 'b', t, p], consigne,
    enonce: `Un article coûte ${p} €. Son prix ${hausse ? 'augmente' : 'baisse'} de ${t} %. Quel est son nouveau prix ?`,
    indice: `${hausse ? 'Augmenter' : 'Baisser'} de ${t} %, c'est multiplier par ${coefficient}.`,
    explication: `${t} % de ${p} = ${v} ; ${p} ${hausse ? '+' : MOINS} ${v} = ${r} €.`, verification: `${p} × ${coefficient} = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresDe(ecrituresEuros(r * 100)));
}

function eq(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 0, 2);
  const { a, b, s, membre } = tirerTel(() => {
    const s = entierNonNul(h, -10, 10);
    if (forme === 0) {
      const a = entierNonNul(h, -20, 20);
      return s + a === 0 ? null : { a, b: s + a, s, membre: 0 };
    }
    const a = parmi(h, [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
    if (forme === 1) return { a, b: a * s, s, membre: 0 };
    const b = entierNonNul(h, -20, 20);
    return a * s + b === 0 ? null : { a, b, s, membre: a * s + b };
  });
  const droite = forme === 2 ? membre : b;
  const enonceEq = forme === 0 ? `x ${sg(a)} ${Math.abs(a)} = ${nb(b)}` : forme === 1 ? `${monome(a)} = ${nb(b)}`
    : `${monome(a)} ${sg(b)} ${Math.abs(b)} = ${nb(droite)}`;
  let explication: string, indice: string, verification: string;
  if (forme === 0) {
    indice = `Isole x : ${a > 0 ? 'enlève' : 'ajoute'} ${Math.abs(a)} des deux côtés.`;
    explication = `${enonceEq} ; x = ${nb(b)} ${a < 0 ? '+' : MOINS} ${Math.abs(a)} = ${nb(s)}.`;
    verification = `${nb(s)} ${sg(a)} ${Math.abs(a)} = ${nb(b)}`;
  } else if (forme === 1) {
    indice = `Divise les deux côtés par ${nb(a)}.`;
    explication = `${enonceEq} ; x = ${nb(b)} ÷ ${par(a)} = ${nb(s)}.`;
    verification = `${nb(a)} × ${par(s)} = ${nb(b)}`;
  } else {
    indice = `Isole x : ${b > 0 ? 'enlève' : 'ajoute'} ${Math.abs(b)} des deux côtés, puis divise par ${nb(a)}.`;
    explication = `${enonceEq} ; ${monome(a)} = ${nb(droite)} ${b < 0 ? '+' : MOINS} ${Math.abs(b)} = ${nb(a * s)} ; x = ${nb(a * s)} ÷ ${par(a)} = ${nb(s)}.`;
    verification = `${nb(a)} × ${par(s)} ${sg(b)} ${Math.abs(b)} = ${nb(droite)}`;
  }
  const c: Champs = {
    ...reperes(o, '3E-MA-11', 'Équations'), valeurs: [forme, a, b, s], consigne, enonce: `Résous : ${enonceEq}`, indice,
    explication: `${explication.replace(/\.$/, '')}. Vérification : ${verification}.`, verification,
  };
  return saisie3e(o, c, `x = ${nb(s)}`, ecrituresX(ecrituresEntier(s)));
}

function valX(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 0, 1);
  const { a, b, v } = tirerTel(() => {
    const a = forme === 0 ? parmi(h, [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]) : entre(h, 2, 9);
    const v = entre(h, -5, 5);
    return v === 0 || v === 1 ? null : { a, b: entierNonNul(h, -20, 20), v };
  });
  const r = forme === 0 ? a * v + b : b - a * v;
  const expression = forme === 0 ? `${monome(a)} ${sg(b)} ${Math.abs(b)}` : `${nb(b)} ${MOINS} ${monome(a)}`;
  const calcul = forme === 0 ? `${nb(a)} × ${par(v)} ${sg(b)} ${Math.abs(b)} = ${nb(a * v)} ${sg(b)} ${Math.abs(b)}`
    : `${nb(b)} ${MOINS} ${a} × ${par(v)} = ${nb(b)} ${MOINS} ${par(a * v)}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-43', 'Calcul littéral'), valeurs: [forme, a, b, v], consigne, enonce: `Calcule ${expression} pour x = ${nb(v)}.`,
    indice: `Remplace x par ${nb(v)} (entre parenthèses s'il est négatif) : ${a}x, c'est ${a} × x.`,
    explication: `${calcul} = ${nb(r)}.`, verification: `${calcul} = ${nb(r)}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

const PRODUITS = [['cahiers', 'cahier'], ['stylos', 'stylo'], ['places de cinéma', 'place de cinéma'], ['tickets de bus', 'ticket de bus']];

function pbProp(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  if (chance(h)) {
    const [objets, objet] = parmi(h, PRODUITS);
    const { u2, n1, n2 } = tirerTel(() => {
      const [u2, n1, n2] = [entre(h, 1, 30), entre(h, 2, 8), entre(h, 2, 12)];
      return n1 !== n2 && n2 * u2 * 50 <= 10_000 ? { u2, n1, n2 } : null;
    });
    const [u, p1, r] = [u2 * 50, n1 * u2 * 50, n2 * u2 * 50];
    const c: Champs = {
      ...reperes(o, '3E-MA-44', 'Proportionnalité'), valeurs: ['A', objets, n1, euros(p1), n2], consigne,
      enonce: `${perso} achète ${n1} ${objets} pour ${euros(p1)} €. Combien coûtent ${n2} ${objets} ?`,
      indice: `Cherche d'abord le prix d'un seul ${objet}.`,
      explication: `${euros(p1)} € ÷ ${n1} = ${euros(u)} € le ${objet} ; ${euros(u)} € × ${n2} = ${euros(r)} €.`, verification: `${euros(p1)} ÷ ${n1} × ${n2} = ${euros(r)}`,
    };
    return saisie3e(o, c, decimal(r, 2, 10_000), ecrituresDe(ecrituresEuros(r)));
  }
  const { u, n1, n2 } = tirerTel(() => {
    const [u, n1, n2] = [5 * entre(h, 10, 20), entre(h, 2, 8), entre(h, 2, 8)];
    return n1 !== n2 ? { u, n1, n2 } : null;
  });
  const [m1, r] = [n1 * u, n2 * u];
  const c: Champs = {
    ...reperes(o, '3E-MA-44', 'Proportionnalité'), valeurs: ['B', n1, m1, n2], consigne,
    enonce: `Pour ${n1} personnes, une recette demande ${m1} g de farine. ${perso} cuisine pour ${n2} personnes. Combien de grammes de farine faut-il ?`,
    indice: 'Cherche d\'abord la farine pour une personne.', explication: `${m1} ÷ ${n1} = ${u} g pour une personne ; ${u} × ${n2} = ${r} g.`,
    verification: `${m1} ÷ ${n1} × ${n2} = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

// ---------- Vitesse ----------

const MOYENS = [{ texte: 'à vélo', min: 12, max: 24 }, { texte: 'en car', min: 40, max: 80 }, { texte: 'en train', min: 60, max: 150 }];
const DUREES = [15, 20, 30, 45, 60, 90, 120, 180];
const dureeTexte = (m: number) => (m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${m % 60} min`);
const heures = (m: number) => ((m * 100) % 60 === 0 ? decimal((m * 100) / 60, 2) : texteFrac(frac(m, 60)));

function pbVit(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const genre = entre(h, 0, 2);
  const { moyen, v, m } = tirerTel(() => {
    const moyen = genre === 2 ? MOYENS[2] : parmi(h, MOYENS);
    const v = entre(h, moyen.min, moyen.max);
    const m = parmi(h, DUREES);
    return (v * m) % 60 === 0 ? { moyen, v, m } : null;
  });
  const d = (v * m) / 60;
  const th = heures(m);
  let enonce: string, r: number, indice: string, explication: string, verification: string;
  if (genre === 0) {
    enonce = `${perso} roule ${moyen.texte} à ${v} km/h pendant ${dureeTexte(m)}. Quelle distance parcourt ${perso} ? (en km)`;
    r = d; indice = 'distance = vitesse × durée (en heures)';
    explication = `${dureeTexte(m)} = ${th} h ; ${v} × ${th} = ${d} km.`; verification = `${v} × ${th} = ${d}`;
  } else if (genre === 1) {
    enonce = `${perso} parcourt ${d} km en ${dureeTexte(m)} ${moyen.texte}. Quelle est sa vitesse moyenne en km/h ?`;
    r = v; indice = 'vitesse = distance ÷ durée (en heures)';
    explication = `${dureeTexte(m)} = ${th} h ; ${d} ÷ ${th} = ${v} km/h.`; verification = `${d} ÷ ${th} = ${v}`;
  } else {
    enonce = `Un train roule à ${v} km/h. Combien de minutes lui faut-il pour parcourir ${d} km ?`;
    r = m; indice = 'durée = distance ÷ vitesse (en heures), puis × 60 pour avoir des minutes';
    explication = `${d} ÷ ${v} = ${texteFrac(frac(d, v))} h ; ${texteFrac(frac(d, v))} × 60 = ${m} min.`; verification = `${d} ÷ ${v} × 60 = ${m}`;
  }
  const c: Champs = { ...reperes(o, '3E-MA-26', 'Grandeurs composées'), valeurs: [genre, v, m], consigne, enonce, indice, explication, verification };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

// ---------- Bouillant ----------

function ench(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 1, 4);
  let calcul: string, explication: string, r10 = 0, rEntier = 0, indice = 'Parenthèses d\'abord, puis multiplication.';
  let valeurs: (string | number)[];
  if (forme <= 2) {
    const { a, b, c: k, d } = tirerTel(() => {
      const [a, b, c, d] = [entierNonNul(h, -12, 12), entierNonNul(h, -12, 12), entierNonNul(h, -12, 12), entierNonNul(h, -12, 12)];
      if (forme === 1 && (Math.abs(b) === 1 || c === d)) return null;
      if (forme === 2 && (a === b || c + d === 0)) return null;
      const r = forme === 1 ? a - b * (c - d) : (a - b) * (c + d);
      return r < -200 || r > 200 ? null : { a, b, c, d };
    });
    valeurs = [forme, a, b, k, d];
    if (forme === 1) {
      const [e, f] = [k - d, b * (k - d)];
      rEntier = a - f;
      calcul = `${nb(a)} ${MOINS} ${par(b)} × (${nb(k)} ${MOINS} ${par(d)})`;
      explication = `${nb(k)} ${MOINS} ${par(d)} = ${nb(e)} ; ${nb(b)} × ${par(e)} = ${nb(f)} ; ${nb(a)} ${MOINS} ${par(f)} = ${nb(rEntier)}.`;
    } else {
      const [e, f] = [a - b, k + d];
      rEntier = e * f;
      calcul = `(${nb(a)} ${MOINS} ${par(b)}) × (${nb(k)} + ${par(d)})`;
      explication = `${nb(a)} ${MOINS} ${par(b)} = ${nb(e)} ; ${nb(k)} + ${par(d)} = ${nb(f)} ; ${nb(e)} × ${par(f)} = ${nb(rEntier)}.`;
    }
    r10 = rEntier * 10;
  } else if (forme === 3) {
    const { A, B, k, plus } = tirerTel(() => {
      const A = entre(h, -95, 95);
      return A % 10 === 0 ? null : { A, B: parmi(h, [5, 15, 25, 35, 45]), k: parmi(h, [2, 4, 6]), plus: chance(h) };
    });
    valeurs = [forme, decimal(A, 1), plus ? 'p' : 'm', decimal(B, 1), k];
    r10 = plus ? A + B * k : A - B * k;
    const signe = plus ? '+' : MOINS;
    calcul = `${decimal(A, 1)} ${signe} ${decimal(B, 1)} × ${k}`;
    explication = `${decimal(B, 1)} × ${k} = ${decimal(B * k, 1)} ; ${decimal(A, 1)} ${signe} ${decimal(B * k, 1)} = ${decimal(r10, 1, 10_000)}.`;
  } else {
    const { a, b } = tirerTel(() => { const b = entierNonNul(h, -20, 20); return { a: entre(h, 2, 9), b }; });
    valeurs = [forme, a, b];
    rEntier = -a * a + b;
    r10 = rEntier * 10;
    calcul = `${MOINS}${a}² ${sg(b)} ${Math.abs(b)}`;
    indice = `Le carré ne porte que sur ${a}, pas sur le signe moins.`;
    explication = `${MOINS}${a}² = ${MOINS}(${a} × ${a}) = ${nb(-a * a)} ; ${nb(-a * a)} ${sg(b)} ${Math.abs(b)} = ${nb(rEntier)}. Attention : (${MOINS}${a})² = ${a * a}, mais ${MOINS}${a}² = ${nb(-a * a)}.`;
  }
  const reponse = decimal(r10, 1, 10_000);
  const c: Champs = {
    ...reperes(o, '3E-MA-37', 'Priorités opératoires'), valeurs, consigne, enonce: `Calcule : ${calcul}`, indice, explication,
    verification: `${calcul} = ${reponse}`,
  };
  return saisie3e(o, c, reponse, ecritures(reponse, 10_000));
}

const ppcm = (a: number, b: number) => (a * b) / pgcd(a, b);

function frac2(h: Hasard, o: Origine): Exercice {
  const somme = chance(h);
  if (somme) {
    const { a, b, c: k, d } = tirerTel(() => {
      const [b, d] = [entre(h, 2, 12), entre(h, 2, 12)];
      if (b === d || ppcm(b, d) > 36) return null;
      const [a, c] = [numerateurPremier(h, b, b - 1), numerateurPremier(h, d, d - 1)];
      return a < b && c < d ? { a, b, c, d } : null;
    });
    const P = ppcm(b, d);
    const r = fracPlus(frac(a, b), frac(k, d));
    if (r.q === 1) return frac2(h, o);
    const num = a * (P / b) + k * (P / d);
    const c: Champs = {
      ...reperes(o, '3E-MA-02', 'Fractions'), valeurs: ['S', a, b, k, d], consigne, enonce: `Calcule (résultat irréductible) : ${a}/${b} + ${k}/${d}`,
      indice: 'Mets les deux fractions au même dénominateur.',
      explication: `${a}/${b} = ${a * (P / b)}/${P} et ${k}/${d} = ${k * (P / d)}/${P} ; ${a * (P / b)}/${P} + ${k * (P / d)}/${P} = ${egal(num, P)}.`,
      verification: `${a}/${b} + ${k}/${d} = ${texteFrac(r)}`,
    };
    const candidats = [frac(a + k, b + d), frac(a + k, P), frac(a * k, b * d)].map(texteFrac);
    return qcm3e(h, o, c, texteFrac(r), candidats, [texteFrac(fracPlus(r, frac(1, 1))), texteFrac(fracMoins(r, frac(1, 1)))]);
  }
  const { a, b, c: k, d } = tirerTel(() => {
    const [b, d] = [entre(h, 2, 9), entre(h, 2, 9)];
    const [a, c] = [numerateurPremier(h, b, 9), numerateurPremier(h, d, 9)];
    return fracDiv(frac(a, b), frac(c, d)).q === 1 ? null : { a, b, c, d };
  });
  const r = fracDiv(frac(a, b), frac(k, d));
  const c: Champs = {
    ...reperes(o, '3E-MA-02', 'Fractions'), valeurs: ['Q', a, b, k, d], consigne, enonce: `Calcule (résultat irréductible) : ${a}/${b} ÷ ${k}/${d}`,
    indice: 'Diviser par une fraction, c\'est multiplier par son inverse.',
    explication: `${a}/${b} ÷ ${k}/${d} = ${a}/${b} × ${d}/${k} = ${egal(a * d, b * k)}.`, verification: `${a}/${b} ÷ ${k}/${d} = ${texteFrac(r)}`,
  };
  const candidats = [frac(a * k, b * d), frac(b * k, a * d), fracPlus(r, frac(1, 1))].map(texteFrac);
  return qcm3e(h, o, c, texteFrac(r), candidats, [texteFrac(fracMoins(r, frac(1, 1)))]);
}

function frPrio(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 1, 3);
  const plus = chance(h);
  const signe = plus ? '+' : MOINS;
  const op = (x: Frac, y: Frac) => (plus ? fracPlus(x, y) : fracMoins(x, y));
  let enonce: string, r: Frac, explication: string;
  if (forme === 1) {
    const { a, c: k, b, m } = tirerTel(() => {
      const b = entre(h, 2, 12);
      const [a, c] = [numerateurPremier(h, b, b - 1), numerateurPremier(h, b, b - 1)];
      const m = entre(h, 2, 5);
      return op(frac(a, b), frac(c * m, b)).p === 0 ? null : { a, b, c, m };
    });
    r = op(frac(a, b), frac(k * m, b));
    enonce = `${a}/${b} ${signe} ${k}/${b} × ${m}`;
    explication = `${k}/${b} × ${m} = ${k * m}/${b} ; ${a}/${b} ${signe} ${k * m}/${b} = ${egal(plus ? a + k * m : a - k * m, b)}.`;
  } else if (forme === 2) {
    const { a, b, c: k, d, m, mult } = tirerTel(() => {
      const b = entre(h, 2, 6);
      const mult = entre(h, 2, Math.floor(12 / b));
      const d = b * mult;
      if (d > 12) return null;
      const [a, c] = [numerateurPremier(h, b, b - 1), numerateurPremier(h, d, d - 1)];
      const multiples = Array.from({ length: 11 }, (_, i) => i + 2).filter((x) => x % d === 0 || (d % 2 === 0 && x % (d / 2) === 0));
      const m = parmi(h, multiples);
      return op(frac(a, b), frac(c, d)).p === 0 ? null : { a, b, c, d, m, mult };
    });
    const somme = op(frac(a, b), frac(k, d));
    r = fracFois(somme, frac(m, 1));
    enonce = `(${a}/${b} ${signe} ${k}/${d}) × ${m}`;
    explication = `${a}/${b} = ${a * mult}/${d} ; ${a * mult}/${d} ${signe} ${k}/${d} = ${egal(plus ? a * mult + k : a * mult - k, d)} ; × ${m} = ${texteFrac(r)}.`;
  } else {
    const { a, b, c: k, d } = tirerTel(() => {
      const [b, d] = [entre(h, 2, 6), entre(h, 2, 6)];
      return { a: numerateurPremier(h, b, b - 1), b, c: numerateurPremier(h, d, d - 1), d };
    });
    const produit = fracFois(frac(a, b), frac(k, d));
    r = fracMoins(frac(1, 1), produit);
    enonce = `1 ${MOINS} ${a}/${b} × ${k}/${d}`;
    explication = `${a}/${b} × ${k}/${d} = ${egal(a * k, b * d)} ; 1 ${MOINS} ${texteFrac(produit)} = ${texteFrac(r)}.`;
  }
  const c: Champs = {
    ...reperes(o, '3E-MA-02', 'Fractions'), valeurs: [forme, signe, enonce], consigne, enonce: `Calcule (résultat irréductible) : ${enonce}`,
    indice: 'La multiplication passe avant l\'addition ; parenthèses d\'abord.', explication, verification: `${enonce} = ${texteFrac(r)}`,
  };
  return saisie3e(o, c, texteFrac(r), ecrituresFraction(r));
}

function pourc2(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 0, 2);
  if (forme === 0) {
    const hausse = chance(h);
    const t = entre(h, 1, 99);
    const k = decimal(100 + (hausse ? t : -t), 2);
    const complet = `${Math.floor((100 + (hausse ? t : -t)) / 100)},${String((100 + (hausse ? t : -t)) % 100).padStart(2, '0')}`;
    const c: Champs = {
      ...reperes(o, '3E-MA-20', 'Pourcentages'), valeurs: ['A', hausse ? 'h' : 'b', t], consigne,
      enonce: `${hausse ? 'Augmenter' : 'Baisser'} de ${t} %, c'est multiplier par… ?`,
      indice: `${hausse ? 'Augmenter' : 'Baisser'} de ${t} %, c'est ${hausse ? `garder 100 % et ajouter ${t} %` : `garder ${100 - t} %`}.`,
      explication: `${hausse ? 'Augmenter' : 'Baisser'} de ${t} %, c'est multiplier par 1 ${hausse ? '+' : MOINS} ${decimal(t, 2)} = ${k}.`, verification: `1 ${hausse ? '+' : MOINS} ${t}/100 = ${k}`,
    };
    return saisie3e(o, c, k, ecrituresDe([k, complet]));
  }
  if (forme === 1) {
    const hausse = chance(h);
    const t = tirerTel(() => { const v = entre(h, 1, 99); return !hausse && v === 50 ? null : v; });
    const k = decimal(100 + (hausse ? t : -t), 2);
    const [meme, contraire] = hausse ? ['augmenter', 'baisser'] : ['baisser', 'augmenter'];
    const c: Champs = {
      ...reperes(o, '3E-MA-20', 'Pourcentages'), valeurs: ['B', hausse ? 'h' : 'b', t], consigne, enonce: `Multiplier un prix par ${k} : c'est…`,
      indice: `Compare ${k} à 1 : ${hausse ? 'plus' : 'moins'} que 1, le prix ${hausse ? 'augmente' : 'baisse'}.`,
      explication: `${k} = 1 ${hausse ? '+' : MOINS} ${decimal(t, 2)} : c'est ${meme} de ${t} %.`,
      verification: `1 ${hausse ? '+' : MOINS} ${t}/100 = ${k}`,
    };
    const candidats = [`${contraire} de ${t} %`, `${hausse ? 'augmenter' : 'baisser'} de ${hausse ? 100 + t : 100 - t} %`, `${meme} de ${decimal(t, 2)} %`];
    return qcm3e(h, o, c, `${meme} de ${t} %`, candidats);
  }
  const { s1, s2, p } = tirerTel(() => {
    const t1 = parmi(h, [10, 20, 25, 50]);
    const t2 = parmi(h, [10, 20, 25, 50]);
    const [s1, s2] = [chance(h) ? t1 : -t1, chance(h) ? t2 : -t2];
    if (t1 === 50 && t2 === 50 && s1 === s2) return null;
    const p = 100 * entre(h, 1, 10);
    return (p * (100 + s1) * (100 + s2)) % 10_000 === 0 ? { s1, s2, p } : null;
  });
  const [v1, r] = [(p * (100 + s1)) / 100, (p * (100 + s1) * (100 + s2)) / 10_000];
  const mot = (s: number) => (s > 0 ? 'augmente' : 'baisse');
  const prix = (v: number) => `${nb(v)} €`;
  const c: Champs = {
    ...reperes(o, '3E-MA-20', 'Pourcentages'), valeurs: ['C', p, s1, s2], consigne,
    enonce: `Un prix de ${p} € ${mot(s1)} de ${Math.abs(s1)} %, puis ${mot(s2)} de ${Math.abs(s2)} %. Quel est le prix final ?`,
    indice: 'Applique les deux coefficients l\'un après l\'autre.',
    explication: `${p} × ${decimal(100 + s1, 2)} = ${nb(v1)} ; ${nb(v1)} × ${decimal(100 + s2, 2)} = ${nb(r)}. On ne peut pas additionner les taux.`,
    verification: `${p} × ${decimal(100 + s1, 2)} × ${decimal(100 + s2, 2)} = ${nb(r)}`,
  };
  const candidats = [(p * (100 + s1 + s2)) / 100, v1, (p * (100 + s2)) / 100].map(prix);
  return qcm3e(h, o, c, prix(r), candidats, [prix(r + 10), prix(r - 10)]);
}

function sci(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 0, 2);
  if (forme === 0) {
    const { mn, k, e } = tirerTel(() => {
      const k = entre(h, 1, 2);
      const mn = k === 1 ? entre(h, 11, 99) : entre(h, 101, 999);
      const e = entre(h, -6, 9);
      return mn % 10 === 0 || e === 0 || e === 1 ? null : { mn, k, e };
    });
    const m = decimal(mn, k);
    const nombre = e - k >= 0 ? decimal(mn * 10 ** (e - k), 0, 1000) : decimal(mn, k - e, 1000, true);
    const r = `${m} × ${dix(e)}`;
    const c: Champs = {
      ...reperes(o, '3E-MA-04', 'Notation scientifique'), valeurs: ['A', nombre], consigne, enonce: `Quelle est la notation scientifique de ${nombre} ?`,
      indice: 'La mantisse est entre 1 et 10 (10 exclu).', explication: `${nombre} = ${m} × ${dixDecimal(e)} = ${r}.`, verification: `${r} = ${nombre}`,
    };
    const candidats = [`${m} × ${dix(-e)}`, `${decimal(mn, k - 1)} × ${dix(e - 1)}`, `${m} × ${dix(e - 1)}`];
    return qcm3e(h, o, c, r, candidats, [`${m} × ${dix(e + 1)}`, `${m} × ${dix(e - 2)}`]);
  }
  if (forme === 1) {
    const { a, b } = tirerTel(() => {
      const [a, b] = [entierNonNul(h, -6, 6), entierNonNul(h, -6, 6)];
      return a + b === 0 ? null : { a, b };
    });
    const s = a + b;
    const r = dix(s);
    const c: Champs = {
      ...reperes(o, '3E-MA-01', 'Puissances'), valeurs: ['B', a, b], consigne, enonce: `${dix(a)} × ${dix(b)} = ?`,
      indice: 'Pour multiplier deux puissances de 10, on additionne les exposants.',
      explication: `On additionne les exposants : ${nb(a)} + ${par(b)} = ${nb(s)}, donc ${dix(a)} × ${dix(b)} = ${r}.`,
      verification: `${nb(a)} + ${par(b)} = ${nb(s)}`,
    };
    const somme = Math.abs(a) + Math.abs(b);
    // [écriture, exposant de 10 qu'elle vaut] : deux choix ne doivent jamais valoir la même chose
    const choix: [string, number][] = [[dix(a * b), a * b], [dix(somme === s ? s + 1 : somme), somme === s ? s + 1 : somme],
      [`100${sup(s)}`, 2 * s]];
    const secours: [string, number][] = [[dix(s + 1), s + 1], [dix(s - 1), s - 1], [dix(s + 2), s + 2]];
    const retenus = choisirChoix<[string, number]>([r, s], choix, secours, ([, e]) => String(e)).map(([texte]) => texte);
    return qcm(o, c, r, melanger(h, retenus));
  }
  const { m1, m2, n, p } = tirerTel(() => {
    const [m1, m2, n, p] = [entre(h, 2, 9), entre(h, 2, 9), entierNonNul(h, -6, 9), entierNonNul(h, -6, 9)];
    const e = n + p + (m1 * m2 >= 10 ? 1 : 0);
    return e < -15 || e > 15 ? null : { m1, m2, n, p };
  });
  const P = m1 * m2;
  const e = n + p + (P >= 10 ? 1 : 0);
  const mantisse = P >= 10 ? decimal(P, 1) : String(P);
  const r = `${mantisse} × ${dix(e)}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-04', 'Notation scientifique'), valeurs: ['C', m1, n, m2, p], consigne,
    enonce: `(${m1} × ${dix(n)}) × (${m2} × ${dix(p)}) = ? (notation scientifique)`,
    indice: 'La mantisse est entre 1 et 10 (10 exclu).',
    explication: P >= 10 ? `${m1} × ${m2} = ${P} et ${dix(n)} × ${dix(p)} = ${dix(n + p)} : ${P} × ${dix(n + p)} = ${r}.`
      : `${m1} × ${m2} = ${P} et ${dix(n)} × ${dix(p)} = ${dix(n + p)} : ${P} × ${dix(n + p)} = ${r}.`,
    verification: `${m1} × ${m2} × ${dix(n + p)} = ${r}`,
  };
  const candidats = [`${P >= 10 ? P : m1 + m2} × ${dix(n + p)}`, `${mantisse} × ${dix(n * p)}`, `${mantisse} × ${dix(e - 1)}`];
  return qcm3e(h, o, c, r, candidats, [`${mantisse} × ${dix(e + 1)}`, `${mantisse} × ${dix(e - 2)}`]);
}

const PREMIERS = [2, 3, 5, 7, 11, 13, 17];

/** Facteurs premiers de n (au plus 17) sous la forme [[p, exposant], …], ou null si un facteur dépasse 17. */
function facteurs(n: number): [number, number][] | null {
  const liste: [number, number][] = [];
  let reste = n;
  for (const p of PREMIERS) {
    let e = 0;
    while (reste % p === 0) { reste /= p; e++; }
    if (e > 0) liste.push([p, e]);
  }
  return reste === 1 ? liste : null;
}
const texteFacteurs = (liste: [number, number][]) => liste.map(([p, e]) => (e === 1 ? String(p) : `${p}${sup(e)}`)).join(' × ');

function decomp(h: Hasard, o: Origine): Exercice {
  const { n, liste } = tirerTel(() => {
    const n = entre(h, 30, 400);
    const liste = facteurs(n);
    return liste && liste.length >= 2 && liste.some(([, e]) => e >= 2) ? { n, liste } : null;
  });
  const r = texteFacteurs(liste);
  const i = liste.findIndex(([, e]) => e >= 2);
  const sans = (modif: (f: [number, number]) => string) => liste.map((f, j) => (j === i ? modif(f) : texteFacteurs([f]))).join(' × ');
  const dernier = liste.length - 1;
  const D1 = sans(([p, e]) => String(p ** e));
  const D2 = sans(([p, e]) => texteFacteurs([[p, e - 1]]));
  const D3 = texteFacteurs(liste.map(([p, e], j) => [p, j === dernier ? e + 1 : e] as [number, number]));
  const suivant = PREMIERS[PREMIERS.indexOf(liste[dernier][0]) + 1] ?? 19;
  const S1 = texteFacteurs(liste.map(([p, e], j) => [j === dernier ? suivant : p, e] as [number, number]));
  const etapes: string[] = [];
  let reste = n;
  for (const [p, e] of liste) for (let k = 0; k < e; k++) { etapes.push(`${reste} ÷ ${p} = ${reste / p}`); reste /= p; }
  const c: Champs = {
    ...reperes(o, '3E-MA-05', 'Nombres premiers'), valeurs: [n], consigne, enonce: `Quelle est la décomposition de ${n} en produit de facteurs premiers ?`,
    indice: 'Divise par 2 tant que tu peux, puis par 3, par 5…', explication: `${etapes.join(' ; ')}. Donc ${n} = ${r}.`,
    verification: `${liste.map(([p, e]) => p ** e).join(' × ')} = ${n}`,
  };
  return qcm3e(h, o, c, r, [D1, D2, D3], [S1]);
}

function eq2(h: Hasard, o: Origine): Exercice {
  const entiere = chance(h);
  const { a, b, c: k, d, s } = tirerTel(() => {
    const [a, c] = [entierNonNul(h, -12, 12), entierNonNul(h, -12, 12)];
    const [b, d] = [entierNonNul(h, -20, 20), entierNonNul(h, -20, 20)];
    if (a === c || b === d) return null;
    const s = frac(d - b, a - c);
    const ok = entiere ? s.q === 1 && Math.abs(s.p) <= 10 : s.q >= 2 && s.q <= 9;
    return ok ? { a, b, c, d, s } : null;
  });
  const cote = (x: number, y: number) => `${monome(x)} ${sg(y)} ${Math.abs(y)}`;
  const enonceEq = `${cote(a, b)} = ${cote(k, d)}`;
  const gauche = fracPlus(fracFois(frac(a, 1), s), frac(b, 1));
  const droite = fracPlus(fracFois(frac(k, 1), s), frac(d, 1));
  const verification = `${nb(a)} × ${parFrac(s)} ${sg(b)} ${Math.abs(b)} = ${texteFrac(gauche)} et ${nb(k)} × ${parFrac(s)} ${sg(d)} ${Math.abs(d)} = ${texteFrac(droite)}`;
  const reponse = `x = ${texteFrac(s)}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-11', 'Équations'), valeurs: [a, b, k, d], consigne, enonce: `Résous : ${enonceEq}`,
    indice: 'Regroupe les x d\'un côté, les nombres de l\'autre.',
    explication: `${monome(a - k)} = ${nb(d - b)} ; x = ${texteFrac(s)}. Vérification : ${verification}.`, verification,
  };
  return saisie3e(o, c, reponse, ecrituresX(ecrituresFraction(s, true)));
}

function valX2(h: Hasard, o: Origine): Exercice {
  const { a, b, k, v } = tirerTel(() => {
    const [a, b, c, v] = [parmi(h, [1, 2, 3, -1, -2]), entre(h, -9, 9), entre(h, -9, 9), entre(h, -5, -2)];
    return b === 0 && c === 0 || a * v * v + b * v + c < -200 || a * v * v + b * v + c > 200 ? null : { a, b, k: c, v };
  });
  const r = a * v * v + b * v + k;
  const termeA = a === 1 ? 'x²' : a === -1 ? `${MOINS}x²` : `${nb(a)}x²`;
  const termeB = b === 0 ? '' : ` ${sg(b)} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
  const termeC = k === 0 ? '' : ` ${sg(k)} ${Math.abs(k)}`;
  const termes = [a * v * v, ...[b * v, k].filter((t) => t !== 0)];
  const somme = termes.map((t, i) => (i === 0 ? nb(t) : `${sg(t)} ${Math.abs(t)}`)).join(' ');
  const expression = `${termeA}${termeB}${termeC}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-43', 'Calcul littéral'), valeurs: [a, b, k, v], consigne, enonce: `Calcule ${expression} pour x = ${nb(v)}.`,
    indice: `Remplace x par (${nb(v)}) avec ses parenthèses : (${nb(v)})² est positif.`,
    explication: `(${nb(v)})² = ${v * v} ; ${expression} devient ${somme} = ${nb(r)}.`, verification: `${somme} = ${nb(r)}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

const TRIPLETS: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]];

function rac2(h: Hasard, o: Origine): Exercice {
  if (chance(h)) {
    const [a, b, k] = parmi(h, TRIPLETS);
    const c: Champs = {
      ...reperes(o, '3E-MA-03', 'Racines carrées'), valeurs: ['A', a, b], consigne, enonce: `Combien vaut √(${a * a} + ${b * b}) ?`,
      indice: 'Calcule d\'abord ce qu\'il y a sous la racine.',
      explication: `${a * a} + ${b * b} = ${k * k} et √${k * k} = ${k} (pas ${a} + ${b} = ${a + b}).`, verification: `${k} × ${k} = ${a * a} + ${b * b}`,
    };
    return qcm3e(h, o, c, String(k), [String(a + b), nb1000(a * a + b * b), decimal((a * a + b * b) * 5, 1)], [String(k + 1), String(k - 1)]);
  }
  const n = tirerTel(() => { const v = entre(h, 2, 200); return Number.isInteger(Math.sqrt(v)) ? null : v; });
  const k = Math.floor(Math.sqrt(n));
  const m = Math.floor(n / 2);
  const encadrement = (x: number) => `${x} et ${x + 1}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-03', 'Racines carrées'), valeurs: ['B', n], consigne, enonce: `√${n} est compris entre…`,
    indice: `Cherche deux carrés qui encadrent ${n}.`, explication: `${k * k} < ${n} < ${(k + 1) ** 2}, donc ${k} < √${n} < ${k + 1}.`,
    verification: `${k}² = ${k * k} et ${k + 1}² = ${(k + 1) ** 2}`,
  };
  return qcm3e(h, o, c, encadrement(k), [encadrement(k - 1), encadrement(k + 1), encadrement(m)], [encadrement(k + 2), encadrement(k + 3)]);
}

const VITESSES = [10, 12, 15, 18, 20, 24, 30];

function pb2Vit(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const { d1, v1, d2, v2, inutile } = tirerTel(() => {
    const [v1, v2] = [parmi(h, VITESSES), parmi(h, VITESSES)];
    const [d1, d2] = [entre(h, 2, 20), entre(h, 2, 20)];
    const [m1, m2] = [(60 * d1) / v1, (60 * d2) / v2];
    if (v1 === v2 || !Number.isInteger(m1) || !Number.isInteger(m2) || m1 < 10 || m1 > 90 || m2 < 10 || m2 > 90) return null;
    const type = entre(h, 0, 2);
    const n = type === 0 ? entre(h, 9, 15) : type === 1 ? parmi(h, [7, 18, 21]) : entre(h, 150, 600);
    if ([d1, d2, v1, v2, m1 + m2].includes(n)) return null;
    return { d1, v1, d2, v2, inutile: [`Le vélo pèse ${n} kg`, `Le vélo a ${n} vitesses`, `Le vélo a coûté ${n} €`][type] };
  });
  const [m1, m2] = [(60 * d1) / v1, (60 * d2) / v2];
  const r = m1 + m2;
  const c: Champs = {
    ...reperes(o, '3E-MA-26', 'Grandeurs composées'), valeurs: [d1, v1, d2, v2], consigne,
    enonce: `${perso} fait un trajet à vélo en deux étapes : ${d1} km à ${v1} km/h, puis ${d2} km à ${v2} km/h. ${inutile}. Combien de minutes dure le trajet en tout ?`,
    indice: 'Calcule la durée de chaque étape, puis ajoute. Toutes les données ne servent pas.',
    explication: `${d1} km à ${v1} km/h : 60 × ${d1} ÷ ${v1} = ${m1} min ; ${d2} km à ${v2} km/h : 60 × ${d2} ÷ ${v2} = ${m2} min ; ${m1} + ${m2} = ${r} min. La donnée « ${inutile} » ne sert pas.`,
    verification: `60 × ${d1} ÷ ${v1} + 60 × ${d2} ÷ ${v2} = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

function pb2Prop(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const { u, n1, n2 } = tirerTel(() => {
    const [u, n1, n2] = [5 * entre(h, 10, 20), entre(h, 2, 8), entre(h, 2, 8)];
    return n1 !== n2 && n2 * u < 1000 ? { u, n1, n2 } : null;
  });
  const [m1, prix] = [n1 * u, entre(h, 1, 3)];
  const r = 1000 - n2 * u;
  const c: Champs = {
    ...reperes(o, '3E-MA-44', 'Proportionnalité'), valeurs: [n1, m1, n2, prix], consigne,
    enonce: `Une recette pour ${n1} personnes demande ${m1} g de farine. Un paquet de farine contient 1 kg et coûte ${prix} €. ${perso} cuisine pour ${n2} personnes avec un paquet neuf. Combien de grammes de farine reste-t-il dans le paquet ?`,
    indice: 'Cherche la farine pour une personne. 1 kg = 1 000 g. Le prix ne sert pas.',
    explication: `${m1} ÷ ${n1} = ${u} g par personne ; ${u} × ${n2} = ${n2 * u} g ; 1 000 − ${n2 * u} = ${r} g.`,
    verification: `1000 − ${m1} ÷ ${n1} × ${n2} = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

// ---------- Feu : notions de 2de ----------

function racSimp(h: Hasard, o: Origine): Exercice {
  const { k, m } = tirerTel(() => {
    const [k, m] = [entre(h, 2, 5), parmi(h, [2, 3, 5, 6, 7])];
    return k * k * m <= 200 ? { k, m } : null;
  });
  const n = k * k * m;
  const ecrit = (a: number, b: number) => `${a === 1 ? '' : a}√${b}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-03', 'Racines carrées'), valeurs: [n], consigne, enonce: `Écris √${n} sous la forme a√b, avec b le plus petit possible.`,
    indice: `Cherche le plus grand carré qui divise ${n}.`,
    explication: `${n} = ${k * k} × ${m} et √${k * k} = ${k} : √${n} = ${ecrit(k, m)}. Vérification : (${ecrit(k, m)})² = ${k * k} × ${m} = ${n}.`,
    verification: `(${ecrit(k, m)})² = ${k * k} × ${m} = ${n}`,
  };
  return qcm3e(h, o, c, ecrit(k, m), [ecrit(k * k, m), ecrit(m, k), ecrit(k + 1, m)], [ecrit(k - 1, m), ecrit(k + 2, m)]);
}

function evolG(h: Hasard, o: Origine): Exercice {
  const { s1, s2, P } = tirerTel(() => {
    const [t1, t2] = [parmi(h, [10, 20, 25, 50]), parmi(h, [10, 20, 25, 50])];
    const [s1, s2] = [chance(h) ? t1 : -t1, chance(h) ? t2 : -t2];
    const P = (100 + s1) * (100 + s2);
    return P % 100 === 0 && P !== 10_000 ? { s1, s2, P } : null;
  });
  const g = P / 100 - 100;
  const phrase = (taux: number) => (taux === 0 ? 'ne change pas' : `${taux > 0 ? 'augmente' : 'baisse'} de ${Math.abs(taux)} %`);
  const mot = (s: number) => (s > 0 ? 'augmente' : 'baisse');
  const coefficient = P / 100;
  const c: Champs = {
    ...reperes(o, '3E-MA-20', 'Évolutions successives et réciproques'), valeurs: [s1, s2], consigne,
    enonce: `Un prix ${mot(s1)} de ${Math.abs(s1)} %, puis ${mot(s2)} de ${Math.abs(s2)} %. Au total, le prix…`,
    indice: 'Multiplie les deux coefficients.',
    explication: `${decimal(100 + s1, 2)} × ${decimal(100 + s2, 2)} = ${decimal(P, 4)} = 1 ${g > 0 ? '+' : MOINS} ${decimal(Math.abs(g), 2)} : le prix ${phrase(g)}.`,
    verification: `${decimal(100 + s1, 2)} × ${decimal(100 + s2, 2)} = ${decimal(P, 4)}`,
  };
  const candidats = [phrase(s1 + s2), phrase(-g), phrase(coefficient < 100 ? -coefficient : coefficient)];
  return qcm3e(h, o, c, phrase(g), candidats, [phrase(g > 0 ? Math.abs(g) + 1 : -(Math.abs(g) + 1)), phrase(g > 0 ? Math.abs(g) - 1 : -(Math.abs(g) - 1))]);
}

const RELATIONS = ['<', '≤', '>', '≥'];
const SENS_CONTRAIRE: Record<string, string> = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' };

function ineq(h: Hasard, o: Origine): Exercice {
  const { a, b, s, relation } = tirerTel(() => {
    const [a, s, b] = [entierNonNul(h, -6, 6), entierNonNul(h, -9, 9), entierNonNul(h, -20, 20)];
    return Math.abs(a) < 2 ? null : { a, b, s, relation: parmi(h, RELATIONS) };
  });
  const cadre = a * s + b;
  const versLaGauche = relation === '<' || relation === '≤';
  const gauche = a > 0 ? versLaGauche : !versLaGauche;
  const ferme = relation === '≤' || relation === '≥';
  const intervalle = (versGauche: boolean, f: boolean, x: number) =>
    versGauche ? `]${MOINS}∞ ; ${nb(x)}${f ? ']' : '['}` : `${f ? '[' : ']'}${nb(x)} ; +∞[`;
  const finale = a > 0 ? relation : SENS_CONTRAIRE[relation];
  const r = intervalle(gauche, ferme, s);
  const c: Champs = {
    ...reperes(o, '3E-MA-11', 'Inéquations'), valeurs: [a, b, relation, cadre], consigne,
    enonce: `Quel est l'ensemble des solutions de ${monome(a)} ${sg(b)} ${Math.abs(b)} ${relation} ${nb(cadre)} ?`,
    indice: 'Comme une équation, mais si tu divises par un nombre négatif, le sens change.',
    explication: `${monome(a)} ${relation} ${nb(cadre - b)} ; on divise par ${nb(a)}${a < 0 ? ' (négatif : le sens change)' : ''} : x ${finale} ${nb(s)} ; solutions ${r}.`,
    verification: `${nb(a)} × ${par(s)} ${sg(b)} ${Math.abs(b)} = ${nb(cadre)}`,
  };
  const candidats = [intervalle(!gauche, ferme, s), intervalle(gauche, !ferme, s), intervalle(gauche, ferme, cadre - b)];
  return qcm3e(h, o, c, r, candidats, [intervalle(gauche, ferme, s + 1), intervalle(gauche, ferme, s - 1)]);
}

function vAbs(h: Hasard, o: Origine): Exercice {
  if (chance(h)) {
    const a = entre(h, -20, -2);
    const c: Champs = {
      ...reperes(o, '3E-MA-21', 'Valeur absolue'), valeurs: ['A', a], consigne, enonce: `Combien vaut |${nb(a)}| ?`,
      indice: 'La valeur absolue est la distance à zéro : elle n\'est jamais négative.',
      explication: `${nb(a)} est à ${-a} de zéro : |${nb(a)}| = ${-a}.`, verification: `|${nb(a)}| = ${-a}`,
    };
    return saisie3e(o, c, nb(-a), ecrituresEntier(-a));
  }
  const negatif = chance(h);
  const { a, b } = tirerTel(() => {
    const [a, b] = [entre(h, -20, 20), entre(h, -20, 20)];
    return a === b || a - b < 0 !== negatif ? null : { a, b };
  });
  const r = Math.abs(a - b);
  const c: Champs = {
    ...reperes(o, '3E-MA-21', 'Valeur absolue'), valeurs: ['B', a, b], consigne,
    enonce: `Combien vaut |${nb(a)} ${MOINS} ${par(b)}| ? (distance entre ${nb(a)} et ${nb(b)})`,
    indice: 'La valeur absolue est la distance à zéro : elle n\'est jamais négative.',
    explication: `${nb(a)} ${MOINS} ${par(b)} = ${nb(a - b)} ; |${nb(a - b)}| = ${r} : il y a ${r} entre ${nb(a)} et ${nb(b)}.`,
    verification: `|${nb(a)} ${MOINS} ${par(b)}| = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

function idRem(h: Hasard, o: Origine): Exercice {
  const { k, c: k2, plus } = tirerTel(() => {
    const [k, c] = [entre(h, 1, 3), entre(h, 1, 9)];
    return pgcd(k, c) !== 1 || (k === 1 && c === 1) ? null : { k, c, plus: chance(h) };
  });
  const signe = plus ? '+' : MOINS;
  const autre = plus ? MOINS : '+';
  const kx = k === 1 ? 'x' : `${k}x`;
  const carre = (u: number, v: number, s: string) => `(${u === 1 ? 'x' : `${u}x`} ${s} ${v})²`;
  const expression = `${k * k === 1 ? '' : k * k}x² ${signe} ${2 * k * k2}x + ${k2 * k2}`;
  const c: Champs = {
    ...reperes(o, '3E-MA-10', 'Identités remarquables'), valeurs: [k, k2, signe], consigne, enonce: `Factorise : ${expression}`,
    indice: 'Le terme du milieu vaut-il 2 × a × b ?',
    explication: `${expression} = ${k === 1 ? 'x²' : `(${kx})²`} ${signe} 2 × ${kx} × ${k2} + ${k2}² = ${carre(k, k2, signe)}.`,
    verification: `${carre(k, k2, signe)} = ${expression}`,
  };
  const candidats = [carre(k, k2, autre), carre(k * k, k2 * k2, signe), `(${kx} + ${k2})(${kx} ${MOINS} ${k2})`];
  return qcm3e(h, o, c, carre(k, k2, signe), candidats, [carre(k, k2 + 1, signe), carre(k, k2 + 2, signe)]);
}

function milieu(h: Hasard, o: Origine): Exercice {
  const { xA, yA, xB, yB } = tirerTel(() => {
    const [xA, yA, xB, yB] = [entre(h, -8, 8), entre(h, -8, 8), entre(h, -8, 8), entre(h, -8, 8)];
    const centre = (xA + xB === 0) && (yA + yB === 0);
    return (xA === xB && yA === yB) || (xA + xB) % 2 !== 0 || (yA + yB) % 2 !== 0 || centre ? null : { xA, yA, xB, yB };
  });
  const [xM, yM] = [(xA + xB) / 2, (yA + yB) / 2];
  const point = (x: number, y: number) => `(${nb(x)} ; ${nb(y)})`;
  const c: Champs = {
    ...reperes(o, '3E-MA-34', 'Géométrie repérée'), valeurs: [xA, yA, xB, yB], consigne,
    enonce: `A(${nb(xA)} ; ${nb(yA)}) et B(${nb(xB)} ; ${nb(yB)}). Quelles sont les coordonnées du milieu de [AB] ?`,
    indice: 'Le milieu est à mi-chemin : fais la moyenne des abscisses, puis des ordonnées.',
    explication: `(${nb(xA)} + ${par(xB)})/2 = ${nb(xM)} ; (${nb(yA)} + ${par(yB)})/2 = ${nb(yM)} : M${point(xM, yM)}.`,
    verification: `(${nb(xA + xB)})/2 = ${nb(xM)} et (${nb(yA + yB)})/2 = ${nb(yM)}`,
  };
  const candidats = [point(xA + xB, yA + yB), point((xB - xA) / 2, (yB - yA) / 2), point(yM, xM)];
  return qcm3e(h, o, c, point(xM, yM), candidats, [point(xM, yM + 1), point(xM, yM - 1)]);
}

const RECIPROQUES: [boolean, number][] = [[true, 25], [true, 100], [true, 60], [true, 150], [false, 20], [false, 50], [false, 60], [false, 75]];

function pb3Recip(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const [hausse, t] = parmi(h, RECIPROQUES);
  const coefficient = 100 + (hausse ? t : -t);
  const g = decimal((1000 * t) / coefficient, 1, 10_000);
  const inverse = decimal(100_000 / coefficient, 3);
  const [aller, retour] = hausse ? ['augmenter', 'baisser'] : ['baisser', 'augmenter'];
  const c: Champs = {
    ...reperes(o, '3E-MA-20', 'Évolutions successives et réciproques'), valeurs: [hausse ? 'h' : 'b', t], consigne,
    enonce: `${perso} voit le prix d'un casque ${aller} de ${t} %. De quel pourcentage ce nouveau prix doit-il ${retour} pour revenir au prix de départ ?`,
    indice: 'Le coefficient du retour est l\'inverse de celui de l\'aller.',
    explication: `× ${decimal(coefficient, 2)} puis × ? = × 1 : ? = 1/${decimal(coefficient, 2)} = ${inverse}, soit ${hausse ? 'une baisse' : 'une hausse'} de ${g} %, pas de ${t} %.`,
    verification: `${decimal(coefficient, 2)} × ${inverse} = 1`,
  };
  return saisie3e(o, c, g, ecritures(g, 10_000));
}

const COUPLES_VITESSE: [number, number][] = [[20, 30], [12, 24], [10, 15], [15, 30], [30, 60]];

function pb3VMoy(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const [x, y] = parmi(h, COUPLES_VITESSE);
  const [v1, v2] = chance(h) ? [x, y] : [y, x];
  const L = ppcm(v1, v2);
  const duree = L / v1 + L / v2;
  const r = (2 * L) / duree;
  const c: Champs = {
    ...reperes(o, '3E-MA-26', 'Grandeurs composées', true), valeurs: [v1, v2], consigne,
    enonce: `${perso} fait l'aller à vélo à ${v1} km/h et le retour, par la même route, à ${v2} km/h. Quelle est la vitesse moyenne sur l'aller-retour, en km/h ?`,
    indice: 'Choisis une longueur de trajet, calcule les deux durées, puis distance totale ÷ durée totale.',
    explication: `Sur ${L} km : aller ${L / v1} h, retour ${L / v2} h ; ${2 * L} km en ${duree} h = ${r} km/h, pas ${decimal((v1 + v2) * 5, 1)}.`,
    verification: `2 × ${v1} × ${v2} ÷ (${v1} + ${v2}) = ${r}`,
  };
  return saisie3e(o, c, nb(r), ecrituresEntier(r));
}

export const catalogue3e: Catalogue = {
  normal: [
    { code: 'REL', fabrique: rel }, { code: 'PRIO', fabrique: prio }, { code: 'FRSIMP', fabrique: frSimp },
    { code: 'FRCALC', fabrique: frCalc }, { code: 'FRNB', fabrique: frNb }, { code: 'PUISS', fabrique: puiss },
    { code: 'RAC', fabrique: rac }, { code: 'POURC', fabrique: pourc }, { code: 'EQ', fabrique: eq }, { code: 'VALX', fabrique: valX },
    { code: 'PB-PROP', probleme: true, fabrique: pbProp }, { code: 'PB-VIT', probleme: true, fabrique: pbVit },
  ],
  bouillant: [
    { code: 'ENCH', fabrique: ench }, { code: 'FRAC2', fabrique: frac2 }, { code: 'FRPRIO', fabrique: frPrio },
    { code: 'POURC2', fabrique: pourc2 }, { code: 'SCI', fabrique: sci }, { code: 'DECOMP', fabrique: decomp },
    { code: 'EQ2', fabrique: eq2 }, { code: 'VALX2', fabrique: valX2 }, { code: 'RAC2', fabrique: rac2 },
    { code: 'PB2-VIT', probleme: true, fabrique: pb2Vit }, { code: 'PB2-PROP', probleme: true, fabrique: pb2Prop },
  ],
  feu: [
    { code: 'RACSIMP', fabrique: racSimp }, { code: 'EVOLG', fabrique: evolG }, { code: 'INEQ', fabrique: ineq },
    { code: 'VABS', fabrique: vAbs }, { code: 'IDREM', fabrique: idRem }, { code: 'MILIEU', fabrique: milieu },
    { code: 'PB3-RECIP', probleme: true, fabrique: pb3Recip }, { code: 'PB3-VMOY', probleme: true, fabrique: pb3VMoy },
  ],
};
