// Générateurs d'échauffement du CM2 (calcul mental et petits problèmes), décrits dans 10-echauffement-cm2.md.
// Les nombres décimaux sont calculés en entiers (n exprimé en 10^-k) pour éviter toute erreur d'arrondi.
import type { Exercice } from '../banque';
import {
  chance, choisirChoix, cleValeur, de, decimal, decimalesUtiles, ecrituresDe, ecrituresEuros, entre, groupes, maj, melanger,
  parmi, pgcd, pluriel, qcm, saisie, tirerTel,
  type Catalogue, type Champs, type Hasard, type Origine,
} from './commun';

const PROGRAMME = 'Programme cycle 3 (BO n° 16 du 17/04/2025)';
const PERSONNAGES = ['Bacoti', '{prenom}'];
/** Objets des problèmes ; « places » seulement dans les achats. */
const OBJETS = ['billets de concert', 'badges', 'posters', 'cordes de guitare', 'baguettes de batterie', 'autocollants', 'cartes', 'bonbons', 'places'];
const SANS_PLACES = OBJETS.filter((objet) => objet !== 'places');
const FEMININS = new Set(['cordes de guitare', 'baguettes de batterie', 'cartes', 'places']);
/** « l'un » ou « l'une » selon le genre de l'objet. */
const lUn = (objet: string) => (FEMININS.has(objet) ? "l'une" : "l'un");

/** Attendu, source et étiquette de notion selon l'intensité (Feu : notion de 6e). */
function reperes(o: Origine, attendu: string, sousPartie: string) {
  if (o.intensite === 'feu') return { attendu, source: `${PROGRAMME}, Sixième, ${sousPartie}`, notion: '6e' };
  return { attendu, source: `${PROGRAMME}, CM2, ${sousPartie} ; exemples de réussite CM2 (eduscol, 2025)` };
}

const nb = (n: number) => decimal(n, 0);
const pw = (z: number) => 10 ** z;
const consigne = 'Réponds.';

/** Question à saisir : la réponse écrite en texte, plus les écritures supplémentaires acceptées. */
const saisieCM2 = (o: Origine, c: Champs, reponse: string, extras: string[] = []) =>
  saisie(o, c, reponse, ecrituresDe([reponse, ...extras]), 'chiffres');

/** QCM : bonne réponse et 3 distracteurs de valeurs toutes différentes, choix mélangés. */
function qcmCM2(h: Hasard, o: Origine, c: Champs, bonne: string, candidats: string[], secours: string[] = []): Exercice {
  return qcm(o, c, bonne, melanger(h, choisirChoix(bonne, candidats, secours, cleValeur)));
}

/** Secours des distracteurs : réponse ± 10, ± 1 si elle est inférieure à 20, ± 0,1 si elle est décimale (n exprimé en 10^-k). */
function secours(n: number, k: number): string[] {
  const pas = k > 0 ? pw(k - 1) : n < 20 ? 1 : 10;
  return [n + pas, n - pas, n + 2 * pas, n - 2 * pas].filter((v) => v >= 0).map((v) => decimal(v, k));
}

const avecZero = (reponse: string) => (reponse.includes(',') ? [] : [`${reponse},0`]);

// ---------- Normal : calcul mental ----------

const FAITS: [number, number][] = [];
for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) FAITS.push([a, b]);
FAITS.push([2, 25], [3, 25], [4, 25], [2, 30], [3, 20], [4, 15], [5, 12], [6, 10]);

function tables(h: Hasard, o: Origine): Exercice {
  const [x, y] = parmi(h, FAITS);
  const [f1, f2] = chance(h) ? [x, y] : [y, x];
  const p = f1 * f2;
  const forme = chance(h) ? 0 : entre(h, 1, 2);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-24', 'Connaître des faits numériques usuels avec des entiers'), valeurs: [`F${forme}`, f1, f2], consigne,
    enonce: forme === 0 ? `${f1} × ${f2} = …` : forme === 1 ? `${f1} × … = ${p}` : `${p} = ${f1} × …`,
    indice: `Récite la table de ${f1}.`, explication: `${f1} × ${f2} = ${p}.`, verification: `${f1} × ${f2} = ${p}`,
  };
  return saisieCM2(o, c, String(forme === 0 ? p : f2));
}

const DOUBLES = [...Array.from({ length: 15 }, (_, i) => i + 6), 25, 30, 35, 40, 45, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 600];

function doubles(h: Hasard, o: Origine): Exercice {
  const n = parmi(h, DOUBLES);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-24', 'Connaître des faits numériques usuels avec des entiers'), valeurs: [n], consigne,
    enonce: `Quel est le double de ${nb(n)} ?`, indice: `Le double, c'est ${nb(n)} + ${nb(n)}.`,
    explication: `${nb(n)} + ${nb(n)} = ${nb(2 * n)}.`, verification: `${nb(n)} + ${nb(n)} = ${nb(2 * n)}`,
  };
  return saisieCM2(o, c, nb(2 * n));
}

const MOITIES = [...Array.from({ length: 15 }, (_, i) => 12 + 2 * i), 50, 60, 70, 80, 90, 100, 120, 150, 200, 300, 400, 500, 600, 800, 1000, 1200];
const IMPAIRS = [1, 3, 5, 7, 9, 11, 13, 15];

function moities(h: Hasard, o: Origine): Exercice {
  const n = parmi(h, [...MOITIES, ...MOITIES, ...IMPAIRS]);
  const r = decimal(n * 5, 1);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-24', 'Connaître des faits numériques usuels avec des entiers'), valeurs: [n], consigne,
    enonce: `Quelle est la moitié de ${nb(n)} ?`, indice: `Cherche le nombre qui, ajouté à lui-même, donne ${nb(n)}.`,
    explication: `${r} + ${r} = ${nb(n)}, donc la moitié de ${nb(n)} est ${r}.`, verification: `${r} + ${r} = ${nb(n)}`,
  };
  return saisieCM2(o, c, r);
}

// Liste fermée des fractions usuelles : [numérateur, dénominateur]
const USUELLES: [number, number][] = [[1, 10], [1, 100], [1, 1000], [1, 4], [1, 2], [3, 4], [3, 2], [4, 2], [5, 2]];
const fraction = (num: number, den: number) => `${num}/${groupes(String(den))}`;
const decimalDe = (num: number, den: number) => decimal((num * 1000) / den, 3);

function fracDec(h: Hasard, o: Origine): Exercice {
  const [num, den] = parmi(h, USUELLES);
  const f = fraction(num, den);
  const d = decimalDe(num, den);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-25', 'Fractions'), valeurs: [num, den], consigne, enonce: `Écris ${f} sous forme décimale.`,
    indice: `${f}, c'est ${num} partagé en ${nb(den)}.`,
    explication: num === 1 && den === 4 ? 'Un quart, c\'est la moitié de 0,5 : 0,25.' : `${f} = ${d}.`,
    verification: `${num} ÷ ${nb(den)} = ${d}`,
  };
  return saisieCM2(o, c, d);
}

const PIEGES_INVERSE: Record<string, string[]> = {
  '0,5': ['1/5', '2/5', '1/4'], '0,25': ['2/5', '3/4', '1/2'], '0,75': ['7/5', '3/5', '1/4'],
  '0,1': ['1/100', '1/1 000', '1/2'], '0,01': ['1/10', '1/1 000', '1/4'], '0,001': ['1/100', '1/10', '1/4'],
  '1,5': ['1/5', '5/2', '1/2'], '2': ['2/4', '3/2', '5/2'], '2,5': ['2/5', '3/2', '5/4'],
};

function fracDecInverse(h: Hasard, o: Origine): Exercice {
  const [num, den] = parmi(h, USUELLES);
  const f = fraction(num, den);
  const d = decimalDe(num, den);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-25', 'Fractions'), valeurs: [num, den], consigne, enonce: `Quelle fraction est égale à ${d} ?`,
    indice: 'Une fraction, c\'est un numérateur divisé par un dénominateur.',
    explication: `${num} ÷ ${nb(den)} = ${d}, donc ${d} = ${f}.`, verification: `${num} ÷ ${nb(den)} = ${d}`,
  };
  return qcmCM2(h, o, c, f, PIEGES_INVERSE[d]);
}

// Relations entre quarts : [a, signe, b] en nombre de quarts
const QUARTS: [number, string, number][] = [[1, '+', 1], [2, '+', 1], [3, '+', 1], [2, '+', 2], [4, '−', 1], [4, '−', 2], [2, '−', 1], [3, '−', 1], [4, '−', 3]];
const TEXTE_QUARTS: Record<number, string> = { 1: '1/4', 2: '1/2', 3: '3/4', 4: '1' };
const NUM_DEN_QUARTS: Record<number, [number, number]> = { 1: [1, 4], 2: [1, 2], 3: [3, 4], 4: [1, 1] };

function fracRel(h: Hasard, o: Origine): Exercice {
  const [qa, signe, qb] = parmi(h, QUARTS);
  const z = signe === '+' ? qa + qb : qa - qb;
  const [A, B, r] = [TEXTE_QUARTS[qa], TEXTE_QUARTS[qb], TEXTE_QUARTS[z]];
  const addition = signe === '+' ? [`${NUM_DEN_QUARTS[qa][0] + NUM_DEN_QUARTS[qb][0]}/${NUM_DEN_QUARTS[qa][1] + NUM_DEN_QUARTS[qb][1]}`] : [];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-25', 'Fractions'), valeurs: [qa, signe, qb], consigne, enonce: `${A} ${signe} ${B} = …`,
    indice: 'Pense à une pizza coupée en 4 parts.',
    explication: `${A} = ${pluriel(qa, 'quart')}, ${B} = ${pluriel(qb, 'quart')} ; ${qa} ${signe} ${qb} = ${pluriel(z, 'quart')} = ${r}.`,
    verification: `${qa} ${signe} ${qb} = ${z} (en quarts)`,
  };
  return qcmCM2(h, o, c, r, [...addition, ...Object.values(TEXTE_QUARTS)]);
}

const NOMS_FRACTION: Record<number, string> = { 2: 'la moitié', 3: 'le tiers', 4: 'le quart', 5: 'le cinquième', 10: 'le dixième' };

function fracQ(h: Hasard, o: Origine): Exercice {
  if (o.intensite === 'bouillant') return fracQGrandeur(h, o);
  const { a, b, N } = tirerTel(() => {
    const b = parmi(h, [2, 3, 4, 5, 10]);
    const a = entre(h, 1, b - 1);
    const N = b * entre(h, 2, Math.floor(100 / b));
    return pgcd(a, b) === 1 && N >= 10 && N <= 100 ? { a, b, N } : null;
  });
  const objets = parmi(h, SANS_PLACES);
  const q = N / b;
  const r = q * a;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-17', 'Fractions'), valeurs: [a, b, N, objets], consigne,
    enonce: a === 1 && NOMS_FRACTION[b] ? `Combien fait ${NOMS_FRACTION[b]} de ${N} ${objets} ?` : `Combien font les ${a}/${b} de ${N} ${objets} ?`,
    indice: `Cherche d'abord 1/${b} de ${N}.`,
    explication: a === 1 ? `${N} ÷ ${b} = ${q}.` : `${N} ÷ ${b} = ${q} ; ${q} × ${a} = ${r}.`,
    verification: `${N} ÷ ${b} × ${a} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function decEnt(h: Hasard, o: Origine): Exercice {
  const k = entre(h, 1, 2);
  const plus = chance(h);
  const { E, X, n } = tirerTel(() => {
    const E = entre(h, 1, 99);
    const f = entre(h, 1, pw(k) - 1);
    const n = entre(h, 1, 9);
    if (f % 10 === 0 || (!plus && E % 10 < n)) return null;
    return { E, X: E * pw(k) + f, n };
  });
  const signe = plus ? '+' : '−';
  const x = decimal(X, k);
  const r = decimal(plus ? X + n * pw(k) : X - n * pw(k), k);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-26', 'Décimaux'), valeurs: [x, signe, n], consigne, enonce: `${x} ${signe} ${n} = …`,
    indice: 'Seul le chiffre des unités change… ou presque.',
    explication: `${x} ${signe} ${n} : ${E} ${signe} ${n} = ${plus ? E + n : E - n}, les chiffres après la virgule ne bougent pas : ${r}.`,
    verification: `${x} ${signe} ${n} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

function compl(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const forme = bouillant ? entre(h, 0, 2) : entre(h, 0, 3);
  let enonce: string, reponse: string, calcul: string, indice: string, k = 0, X = 0, cible = 0;
  if (bouillant) {
    if (forme === 0) {
      const cd = tirerTel(() => { const v = entre(h, 1, 99); return v % 10 === 0 ? null : v; });
      enonce = `${decimal(cd, 2)} + … = 1`; reponse = decimal(100 - cd, 2); calcul = `${decimal(cd, 2)} + ${reponse} = 1`; k = 2;
    } else {
      const E = forme === 1 ? entre(h, 1, 98) : entre(h, 10, 98);
      X = E * 10 + entre(h, 1, 9);
      cible = forme === 1 ? (Math.floor(E / 10) + 1) * 10 : 100;
      reponse = decimal(cible * 10 - X, 1);
      enonce = `${decimal(X, 1)} + … = ${cible}`; calcul = `${decimal(X, 1)} + ${reponse} = ${cible}`;
    }
    indice = 'Complète d\'abord à l\'unité, puis à la dizaine.';
  } else if (forme <= 1) {
    const d = entre(h, 1, 9);
    const E = forme === 0 ? 0 : entre(h, 1, 20);
    X = E * 10 + d;
    reponse = decimal(10 - d, 1);
    enonce = `${decimal(X, 1)} + … = ${E + 1}`; calcul = `${decimal(X, 1)} + ${reponse} = ${E + 1}`;
    if (forme === 0) { enonce = `${decimal(X, 1)} + … = 1`; calcul = `${decimal(X, 1)} + ${reponse} = 1`; }
    indice = 'Combien de dixièmes manque-t-il pour faire 10 dixièmes ?';
  } else {
    const n = tirerTel(() => { const v = entre(h, 11, forme === 2 ? 99 : 89); return v % 10 === 0 ? null : v; });
    cible = forme === 2 ? (Math.floor(n / 10) + 1) * 10 : 100;
    reponse = String(cible - n);
    enonce = `${n} + … = ${cible}`; calcul = `${n} + ${reponse} = ${cible}`;
    indice = 'Avance jusqu\'à la dizaine.';
  }
  const c: Champs = {
    ...reperes(o, 'CM2-MA-24', 'Connaître des faits numériques usuels avec des entiers'), valeurs: [`F${forme}`, enonce],
    consigne, enonce, indice, explication: `${calcul}.`, verification: calcul,
  };
  return saisieCM2(o, c, reponse);
}

/** Les p de 8, 9, 18, 19, …, 98, 99. */
const ajoutsProches = (h: Hasard) => 10 * entre(h, 0, 9) + parmi(h, [8, 9]);

function plus9(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const decimale = bouillant && chance(h);
  const { a, p, plus, k } = tirerTel(() => {
    const p = ajoutsProches(h);
    if (p < 8) return null;
    if (decimale) return { a: 10 * entre(h, 10, 98) + entre(h, 1, 9), p, plus: true, k: 1 };
    const a = bouillant ? entre(h, 1000, 9999) : entre(h, 20, 1000);
    const plus = chance(h);
    if (!bouillant && (a - p < 10 && !plus || (a % 10 === 0 && !chance(h, 0.2)))) return null;
    return { a, p, plus, k: 0 };
  });
  const pp = Math.ceil(p / 10) * 10;
  const diff = pp - p;
  const signe = plus ? '+' : '−';
  const A = decimal(a, k);
  const r = decimal(plus ? a + p * pw(k) : a - p, k);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-28', 'Calcul mental'), valeurs: [A, signe, p], consigne, enonce: `${A} ${signe} ${p} = …`,
    indice: `${p}, c'est ${pp} moins ${diff}.`,
    explication: plus ? `${A} + ${p} = ${A} + ${pp} − ${diff} = ${r}.` : `${A} − ${p} = ${A} − ${pp} + ${diff} = ${r}.`,
    verification: `${A} ${signe} ${p} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

// ---------- ×10, ×100, ×1 000 ----------

function x10(h: Hasard, o: Origine): Exercice {
  if (o.intensite === 'bouillant') return x10Chaine(h, o);
  const { n, d, z, mult } = tirerTel(() => {
    const mult = chance(h);
    const d = entre(h, mult ? 1 : 0, 3);
    const z = entre(h, 1, 3);
    if (!mult && d + z > 3) return null;
    if (d === 0) return { n: entre(h, 2, 999), d, z, mult };
    const f = entre(h, 1, pw(d) - 1);
    return f % 10 === 0 ? null : { n: entre(h, 0, 999) * pw(d) + f, d, z, mult };
  });
  const x = decimal(n, d);
  const k = nb(pw(z));
  const r = mult ? decimal(n * pw(z), d) : decimal(n, d + z);
  const signe = mult ? '×' : '÷';
  const c: Champs = {
    ...reperes(o, 'CM2-MA-27', 'Décimaux'), valeurs: [x, signe, k], consigne, enonce: `${x} ${signe} ${k} = …`,
    indice: mult ? `× ${k} : chaque chiffre prend une valeur ${k} fois plus grande.` : `÷ ${k} : chaque chiffre prend une valeur ${k} fois plus petite.`,
    explication: `${x} ${signe} ${k} = ${r} : la virgule se déplace de ${pluriel(z, 'rang')} vers la ${mult ? 'droite' : 'gauche'}.`,
    verification: `${x} ${signe} ${k} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

function x10Chaine(h: Hasard, o: Origine): Exercice {
  const { n, d, z1, z2 } = tirerTel(() => {
    const d = entre(h, 1, 2);
    const f = entre(h, 1, pw(d) - 1);
    const z1 = entre(h, 1, 3);
    const z2 = entre(h, 1, 3);
    if (f % 10 === 0 || z1 === z2) return null;
    const n = entre(h, 0, 99) * pw(d) + f;
    // résultat : au plus 3 décimales utiles et au plus 99 999
    const petit = decimalesUtiles(n * pw(z1), d + z2) <= 3 && (n * pw(z1)) / pw(d + z2) <= 99_999;
    return petit ? { n, d, z1, z2 } : null;
  });
  const x = decimal(n, d);
  const [k1, k2] = [nb(pw(z1)), nb(pw(z2))];
  const r = decimal(n * pw(z1), d + z2);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-27', 'Décimaux'), valeurs: [x, k1, k2], consigne, enonce: `${x} × ${k1} ÷ ${k2} = …`,
    indice: 'Fais les deux étapes l\'une après l\'autre.',
    explication: `${x} × ${k1} = ${decimal(n * pw(z1), d)} ; ${decimal(n * pw(z1), d)} ÷ ${k2} = ${r}.`,
    verification: `${x} × ${k1} ÷ ${k2} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

function x10Piege(h: Hasard, o: Origine): Exercice {
  const { n, d, z, mult } = tirerTel(() => {
    const mult = chance(h);
    const d = entre(h, mult ? 1 : 0, 2);
    const z = entre(h, 1, 3);
    if (!mult && d + z > 3) return null;
    if (d === 0) return { n: entre(h, 2, 999), d, z, mult };
    const f = entre(h, 1, pw(d) - 1);
    return f % 10 === 0 ? null : { n: entre(h, 0, 99) * pw(d) + f, d, z, mult };
  });
  const x = decimal(n, d);
  const k = nb(pw(z));
  const signe = mult ? '×' : '÷';
  const calcul = (multiplie: boolean, zz: number) => (multiplie ? decimal(n * pw(zz), d) : decimal(n, d + zz));
  const r = calcul(mult, z);
  // pièges : zéros ajoutés sans bouger la virgule, puissance de 10 voisine, sens inversé
  const zeros = (d === 0 ? ',' : '') + '0'.repeat(z);
  const voisine = z === 2 ? 1 : 2;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-27', 'Décimaux'), valeurs: [x, signe, k], consigne, enonce: `${x} ${signe} ${k} = …`,
    indice: 'Les chiffres changent de rang ; ajouter un zéro derrière la virgule ne change rien.',
    explication: `${x} ${signe} ${k} = ${r} : la virgule se déplace de ${pluriel(z, 'rang')} vers la ${mult ? 'droite' : 'gauche'}.`,
    verification: `${x} ${signe} ${k} = ${r}`,
  };
  return qcmCM2(h, o, c, r, [`${x}${zeros}`, calcul(mult, voisine), calcul(!mult, z)]);
}

function prodDiz(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const multiple10 = bouillant && chance(h, 1 / 3);
  const { a, b, i, j } = tirerTel(() => {
    const a = entre(h, 2, 9);
    const b = entre(h, 2, 9);
    const i = entre(h, 0, bouillant ? 3 : 2);
    const j = entre(h, 0, bouillant ? 3 : 2);
    const somme = i + j;
    if (bouillant ? somme < 3 || somme > 6 : somme < 1 || somme > 3) return null;
    return bouillant && multiple10 !== ((a * b) % 10 === 0) ? null : { a, b, i, j };
  });
  const s = i + j;
  const r = a * b * pw(s);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-29', 'Calcul mental'), valeurs: [a * pw(i), b * pw(j)], consigne,
    enonce: `${nb(a * pw(i))} × ${nb(b * pw(j))} = …`,
    indice: bouillant ? `Compte tous les zéros, même celui de ${a} × ${b}.` : `Calcule ${a} × ${b}, puis compte les zéros.`,
    explication: `${a} × ${b} = ${a * b} ; ${a * b} × ${nb(pw(s))} = ${nb(r)}.`,
    verification: `${nb(a * pw(i))} × ${nb(b * pw(j))} = ${nb(r)}`,
  };
  if (!bouillant) return saisieCM2(o, c, nb(r));
  return qcmCM2(h, o, c, nb(r), [nb(r / 10), nb(r * 10), nb(r / 100)]);
}

function div48(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const d = chance(h) ? 4 : 8;
  const n = tirerTel(() => {
    if (!bouillant) {
      const q = d === 4 ? entre(h, 11, 60) : entre(h, 11, 125);
      return q % 10 === 0 ? null : d * q;
    }
    if (d === 4) { const n = entre(h, 21, 999); return n % 4 === 0 ? null : n; }
    const n = entre(h, 100, 1000);
    return n % 2 === 0 && n % 8 !== 0 ? n : null;
  });
  const demis = [decimal(n * 5, 1), decimal(n * 25, 2), decimal(n * 125, 3)].slice(0, d === 4 ? 2 : 3);
  const r = d === 4 ? decimal(n * 25, 2) : decimal(n * 125, 3);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-30', 'Calcul mental'), valeurs: [n, d], consigne, enonce: `${nb(n)} ÷ ${d} = …`,
    indice: bouillant ? `Moitié, moitié${d === 8 ? ', moitié' : ''}. Le dernier pas peut donner une virgule.`
      : `Prends la moitié, puis encore la moitié${d === 8 ? ', puis encore la moitié' : ''}.`,
    explication: bouillant ? `${nb(n)} → ${demis.join(' → ')}.` : `${nb(n)} ÷ 2 = ${demis[0]} ; ÷ 2 = ${demis[1]}${d === 8 ? ` ; ÷ 2 = ${demis[2]}` : ''}.`,
    verification: `${nb(n)} ÷ ${d} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

function x5(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const par50 = chance(h);
  const { X, k } = tirerTel(() => {
    if (bouillant) {
      const n = entre(h, 11, 999);
      return n % 10 === 0 || (par50 && ![2, 4, 6, 8].includes(n % 10)) ? null : { X: n, k: 2 };
    }
    if (chance(h)) {
      const x = par50 ? parmi(h, [12, 14, 16, 18]) : entre(h, 11, 99);
      return x % 10 === 0 ? null : { X: x, k: 0 };
    }
    const E = par50 ? entre(h, 1, 19) : entre(h, 1, 99);
    const d = par50 ? parmi(h, [2, 4, 6, 8]) : entre(h, 1, 9);
    return { X: E * 10 + d, k: 1 };
  });
  const f = par50 ? 50 : 5;
  const x = decimal(X, k);
  const r = decimal(f * X, k);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-30', 'Calcul mental'), valeurs: [f, x], consigne, enonce: `${f} × ${x} = …`,
    indice: bouillant ? `× 10 (ou × 100), puis la moitié.` : `× ${f}, c'est × ${par50 ? 100 : 10} puis la moitié.`,
    explication: `${par50 ? 100 : 10} × ${x} = ${decimal(X * (par50 ? 100 : 10), k)} ; la moitié : ${r}.`,
    verification: `${f} × ${x} = ${r}`,
  };
  return saisieCM2(o, c, r, avecZero(r));
}

function decAdd(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const { n1, n2 } = tirerTel(() => {
    const n1 = entre(h, bouillant ? 11 : 1, 99);
    const n2 = entre(h, bouillant ? 11 : 1, 99);
    const d = (n1 % 10) + (n2 % 10);
    if (bouillant) return n1 % 10 !== 0 && n2 % 10 !== 0 && d > 10 ? { n1, n2 } : null;
    return (n1 % 10 !== 0 || n2 % 10 !== 0) && d <= 10 ? { n1, n2 } : null;
  });
  const [E1, E2, d1, d2] = [Math.floor(n1 / 10), Math.floor(n2 / 10), n1 % 10, n2 % 10];
  const r = decimal(n1 + n2, 1);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-28', 'Calcul mental'), valeurs: [decimal(n1, 1), decimal(n2, 1)], consigne,
    enonce: `${decimal(n1, 1)} + ${decimal(n2, 1)} = …`,
    indice: bouillant ? `${d1} dixièmes + ${d2} dixièmes = ${d1 + d2} dixièmes, c'est-à-dire…` : 'Ajoute les unités, puis les dixièmes.',
    explication: `(${E1} + ${E2}) + (${decimal(d1, 1)} + ${decimal(d2, 1)}) = ${E1 + E2} + ${decimal(d1 + d2, 1)} = ${r}.`,
    verification: `${decimal(n1, 1)} + ${decimal(n2, 1)} = ${r}`,
  };
  if (!bouillant) return saisieCM2(o, c, r, avecZero(r));
  const unites = E1 + E2;
  return qcmCM2(h, o, c, r, [`${unites},${d1 + d2}`, `${unites},${d1 + d2 - 10}`, decimal(n1 + n2 + 10, 1)], secours(n1 + n2, 1));
}

function distrib(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const { f, b } = tirerTel(() => {
    const f = bouillant ? 10 + entre(h, 2, 9) : parmi(h, [11, 12, 21]);
    const b = bouillant ? entre(h, 12, 60) : f === 21 ? entre(h, 11, 30) : entre(h, 12, 45);
    return b % 10 === 0 ? null : { f, b };
  });
  const [a1, a2] = chance(h) ? [f, b] : [b, f];
  const dizaines = Math.floor(f / 10) * 10;
  const u = f - dizaines;
  const r = f * b;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-29', 'Calcul mental'), valeurs: [a1, a2], consigne, enonce: `${a1} × ${a2} = …`,
    indice: bouillant ? `${f} fois ${b}, c'est 10 fois ${b} plus ${u} fois ${b}.` : `${f}, c'est ${dizaines} + ${u}.`,
    explication: `${dizaines} × ${b} + ${u} × ${b} = ${nb(dizaines * b)} + ${nb(u * b)} = ${nb(r)}.`,
    verification: `${a1} × ${a2} = ${nb(r)}`,
  };
  return saisieCM2(o, c, nb(r));
}

function moitDec(h: Hasard, o: Origine): Exercice {
  if (o.intensite === 'bouillant') return moitDecBouillant(h, o);
  const double = chance(h);
  const X = tirerTel(() => {
    if (double) { const v = entre(h, 11, 500); return v % 10 === 0 ? null : v; }
    return 10 * 2 * entre(h, 1, 24) + parmi(h, [2, 4, 6, 8]);
  });
  const x = decimal(X, 1);
  const r = decimal(double ? 2 * X : X / 2, 1);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-30', 'Calcul mental'), valeurs: [double ? 'D' : 'M', x], consigne,
    enonce: double ? `Quel est le double de ${x} ?` : `Quelle est la moitié de ${x} ?`,
    indice: double ? 'Double les unités, puis les dixièmes.' : 'Partage en deux les unités, puis les dixièmes.',
    explication: `${x} = ${X} dixièmes ; ${double ? 2 * X : X / 2} dixièmes = ${r}.`,
    verification: double ? `${x} × 2 = ${r}` : `${r} × 2 = ${x}`,
  };
  return saisieCM2(o, c, r, avecZero(r));
}

function moitDecBouillant(h: Hasard, o: Origine): Exercice {
  const k = entre(h, 1, 2);
  const { E, dd } = tirerTel(() => {
    const dd = entre(h, 1, pw(k) - 1);
    return dd % 2 === 0 && dd % 10 !== 0 ? { E: 2 * entre(h, 0, 24) + 1, dd } : null;
  });
  const X = E * pw(k) + dd;
  const x = decimal(X, k);
  const r = decimal(X / 2, k);
  const moitieDecimale = String(dd / 2).padStart(k, '0');
  const unite = k === 1 ? 'dixièmes' : 'centièmes';
  const c: Champs = {
    ...reperes(o, 'CM2-MA-30', 'Calcul mental'), valeurs: [x], consigne, enonce: `Quelle est la moitié de ${x} ?`,
    indice: `${x}, c'est ${X} ${unite}.`, explication: `${X} ${unite} ÷ 2 = ${X / 2} ${unite} = ${r}.`, verification: `${r} × 2 = ${x}`,
  };
  return qcmCM2(h, o, c, r, [`${Math.floor(E / 2)},${moitieDecimale}`, `${Math.ceil(E / 2)},${moitieDecimale}`, decimal(E * 5, 1)], secours(X / 2, k));
}

// ---------- Bouillant : autres générateurs ----------

function quart(h: Hasard, o: Origine): Exercice {
  const facteur = parmi(h, ['0,25', '0,75', '0,5']);
  const n = tirerTel(() => {
    const v = entre(h, 12, 100);
    if (facteur === '0,5') return v % 2 === 0 && v % 10 !== 0 ? v : null;
    return v % 4 === 0 ? v : null;
  });
  const r = String(facteur === '0,25' ? n / 4 : facteur === '0,75' ? (3 * n) / 4 : n / 2);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-25', 'Fractions'), valeurs: [facteur, n], consigne, enonce: `${facteur} × ${n} = …`,
    indice: facteur === '0,25' ? '0,25, c\'est un quart.' : facteur === '0,75' ? '0,75, c\'est trois quarts.' : '0,5, c\'est une moitié.',
    explication: facteur === '0,25' ? `0,25 × ${n} = ${n} ÷ 4 = ${r}.`
      : facteur === '0,75' ? `0,75 × ${n} = ${n} ÷ 4 × 3 = ${n / 4} × 3 = ${r}.` : `0,5 × ${n} = ${n} ÷ 2 = ${r}.`,
    verification: `${facteur} × ${n} = ${r}`,
  };
  return saisieCM2(o, c, r, avecZero(r));
}

const UNITES_GRANDEUR = ['g', 'kg', 'm', '€', 'L'];

function fracQGrandeur(h: Hasard, o: Origine): Exercice {
  const { a, b, q, unite } = tirerTel(() => {
    const b = entre(h, 3, 12);
    const a = entre(h, 2, b - 1);
    const q = entre(h, 2, Math.floor(1000 / b));
    return pgcd(a, b) === 1 ? { a, b, q, unite: parmi(h, UNITES_GRANDEUR) } : null;
  });
  const N = b * q;
  const r = q * a;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-17', 'Fractions'), valeurs: [a, b, N, unite], consigne, enonce: `Combien font les ${a}/${b} de ${nb(N)} ${unite} ?`,
    indice: `Cherche d'abord 1/${b} de ${nb(N)} ${unite}.`, explication: `${nb(N)} ÷ ${b} = ${nb(q)} ; ${nb(q)} × ${a} = ${nb(r)}.`,
    verification: `${nb(N)} ÷ ${b} × ${a} = ${nb(r)}`,
  };
  return qcmCM2(h, o, c, nb(r), [nb(q), nb(N - r), nb(r + q)], secours(r, 0));
}

function parenth(h: Hasard, o: Origine): Exercice {
  const { enonce, etapes, r } = tirerTel(() => {
    /** Une parenthèse de valeur v (de 2 à 12) écrite comme somme ou différence. */
    const parenthese = (v: number) => {
      if (chance(h)) { const a = entre(h, 1, v - 1); return { texte: `${a} + ${v - a}`, calcul: `${a} + ${v - a} = ${v}` }; }
      const b = entre(h, 2, 10);
      return { texte: `${v + b} − ${b}`, calcul: `${v + b} − ${b} = ${v}` };
    };
    if (chance(h)) {
      const [v1, v2] = [entre(h, 2, 12), entre(h, 2, 12)];
      const [p1, p2] = [parenthese(v1), parenthese(v2)];
      return { enonce: `(${p1.texte}) × (${p2.texte}) = …`, etapes: `${p1.calcul} ; ${p2.calcul} ; ${v1} × ${v2} = ${v1 * v2}.`, r: v1 * v2 };
    }
    const a = entre(h, 20, 100), b = entre(h, 2, 9), v = entre(h, 2, 12);
    const p = parenthese(v);
    const r = a - b * v;
    return r <= 0 || r > 150 ? null : { enonce: `${a} − (${b} × (${p.texte})) = …`, etapes: `${p.calcul} ; ${b} × ${v} = ${b * v} ; ${a} − ${b * v} = ${r}.`, r };
  });
  const c: Champs = {
    ...reperes(o, 'CM2-MA-32', 'Les quatre opérations'), valeurs: [enonce], consigne, enonce,
    indice: 'Commence par la parenthèse la plus à l\'intérieur.', explication: etapes, verification: `${enonce.replace(' = …', '')} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

// ---------- Feu : notions de 6e ----------

function x01(h: Hasard, o: Origine): Exercice {
  const { n, d, z } = tirerTel(() => {
    const d = chance(h) ? 0 : 1;
    const z = entre(h, 1, 3);
    if (d + z > 3) return null;
    if (d === 0) {
      const n = entre(h, 2, 999);
      return n % 10 === 0 && z === 1 && !chance(h, 0.2) ? null : { n, d, z };
    }
    const f = entre(h, 1, 9);
    return { n: entre(h, 0, 999) * 10 + f, d, z };
  });
  const x = decimal(n, d);
  const k = decimal(1, z);
  const r = decimal(n, d + z);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-27', 'Multiplier un nombre entier ou décimal par 0,1, 0,01 et 0,001'), valeurs: [x, k], consigne,
    enonce: `${x} × ${k} = …`, indice: `× ${k}, c'est comme ÷ ${nb(pw(z))}.`,
    explication: `${x} × ${k} = ${x} ÷ ${nb(pw(z))} = ${r}.`, verification: `${x} × ${k} = ${r}`,
  };
  return saisieCM2(o, c, r);
}

function prodDec(h: Hasard, o: Origine): Exercice {
  const { m, n } = tirerTel(() => {
    const m = entre(h, 2, 25);
    const n = entre(h, 2, 9);
    return m % 10 === 0 || m * n > 99 ? null : { m, n };
  });
  const r = decimal(m * n, 2);
  const [a, b] = [decimal(m, 1), decimal(n, 1)];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-33', 'Calculer le produit de deux nombres décimaux'), valeurs: [a, b], consigne, enonce: `${a} × ${b} = …`,
    indice: 'Calcule sans les virgules, puis compte les chiffres après la virgule.',
    explication: `${m} × ${n} = ${m * n} ; dixièmes × dixièmes = centièmes : ${r}.`, verification: `${a} × ${b} = ${r}`,
  };
  const zeroFinal = (m * n) % 10 === 0 ? [`${r}0`] : [];
  return saisieCM2(o, c, r, zeroFinal);
}

const POURCENTAGES: Record<number, [number, number]> = { 10: [1, 10], 20: [1, 5], 25: [1, 4], 50: [1, 2], 75: [3, 4] };

function pourc(h: Hasard, o: Origine): Exercice {
  const t = parmi(h, [10, 20, 25, 50, 75]);
  const [a, d] = POURCENTAGES[t];
  const N = d * entre(h, Math.ceil(20 / d), Math.floor(200 / d));
  const r = (N / d) * a;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Pourcentages'), valeurs: [t, N], consigne, enonce: `Combien font ${t} % de ${N} ?`,
    indice: '25 %, c\'est un quart ; 10 %, c\'est un dixième.',
    explication: `${t} % de ${N} = ${N} ÷ ${d}${a > 1 ? ` × ${a}` : ''} = ${r}.`, verification: `${N} × ${t} ÷ 100 = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function arrondi(h: Hasard, o: Origine): Exercice {
  const k = entre(h, 2, 3);
  const { X, chiffre } = tirerTel(() => {
    const chiffre = entre(h, 1, 9);
    return chiffre === 5 ? null : { X: entre(h, 1, 99) * pw(k) + entre(h, 0, pw(k - 1) - 1) * 10 + chiffre, chiffre };
  });
  const cible = k - 1;
  const unite = cible === 1 ? 'dixième' : 'centième';
  const bas = Math.floor(X / 10);
  const arrondi = chiffre >= 5 ? bas + 1 : bas;
  /** Valeur écrite avec toutes ses décimales (« 6,0 », « 2,40 »). */
  const complet = (v: number) => `${Math.floor(v / pw(cible))},${String(v % pw(cible)).padStart(cible, '0')}`;
  const x = decimal(X, k);
  const r = complet(arrondi);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-22', 'Valeur arrondie d\'un nombre décimal'), valeurs: [x, unite], consigne, enonce: `Arrondi au ${unite} de ${x}`,
    indice: 'Regarde le chiffre juste après : 5 ou plus, on monte.',
    explication: `${x} est entre ${complet(bas)} et ${complet(bas + 1)}, plus près de ${r}.`, verification: `${x} ≈ ${r}`,
  };
  // « 6,0 », « 6 » et « 6.0 » pour un entier ; « 2,40 » et « 2,4 » sinon
  return saisieCM2(o, c, r, [decimal(arrondi, cible)]);
}

// Fractions non décimales : [numérateur, dénominateur, pièges au centième]
const NON_DECIMALES: [number, number, string[]][] = [
  [1, 3, ['0,3', '0,13', '0,34']], [2, 3, ['0,66', '0,23', '0,6']], [1, 6, ['0,16', '0,61', '0,1']], [1, 9, ['0,1', '0,19', '0,9']],
];

function arrondiFrac(h: Hasard, o: Origine): Exercice {
  const [num, den, pieges] = parmi(h, NON_DECIMALES);
  const millièmes = Math.floor((num * 1000) / den);
  const r = decimal(Math.floor((millièmes + 5) / 10), 2);
  const c: Champs = {
    ...reperes(o, 'CM2-MA-22', 'Valeur arrondie de certains nombres non décimaux'), valeurs: [num, den], consigne,
    enonce: `Valeur arrondie au centième de ${num}/${den}`, indice: `Fais la division : ${num} ÷ ${den}.`,
    explication: `${num} ÷ ${den} = 0,${String(millièmes).padStart(3, '0')}… ; au centième : ${r}.`, verification: `${num} ÷ ${den} ≈ ${r}`,
  };
  return qcmCM2(h, o, c, r, pieges);
}

// ---------- Petits problèmes ----------

const objetsDe = (objets: string) => `${de(objets)}${objets}`;
const inutiles = (n: number) => [`Le concert commence à ${n} h.`, `La salle a ${n} places.`, 'Bacoti a 6 cordes à sa guitare.', `Le trajet dure ${n} minutes.`];

/** Une phrase de donnée inutile et son nombre ; `interdits` : nombres à ne pas utiliser (ceux des choix). */
function donneeInutile(h: Hasard, interdits: number[] = []): string {
  return tirerTel(() => {
    const type = entre(h, 0, 3);
    const n = type === 0 ? entre(h, 14, 21) : type === 1 ? parmi(h, [200, 300, 500]) : type === 2 ? 6 : entre(h, 10, 45);
    return interdits.includes(n) ? null : inutiles(n)[type];
  });
}

/** Les données utiles et la phrase inutile dans un ordre tiré au hasard, puis la question. */
const agencer = (h: Hasard, utile: string, inutile: string, question: string) =>
  chance(h) ? `${inutile} ${utile} ${question}` : `${utile} ${inutile} ${question}`;

function pbAchat(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const objets = parmi(h, OBJETS);
  const { n, p } = chance(h) ? { n: entre(h, 2, 9), p: entre(h, 2, 12) } : { n: entre(h, 2, 6), p: parmi(h, [15, 20, 25]) };
  const r = n * p;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-36', 'Résolution de problèmes'), valeurs: [objets, n, p], consigne,
    enonce: `${perso} achète ${n} ${objets} à ${p} € ${lUn(objets)}. Combien d'euros faut-il payer ?`,
    indice: `${n} fois ${p} €.`, explication: `${n} × ${p} = ${r} ; il faut payer ${r} €.`, verification: `${n} × ${p} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function pbPartage(h: Hasard, o: Origine): Exercice {
  const objets = parmi(h, SANS_PLACES);
  const { k, q } = tirerTel(() => {
    const k = entre(h, 2, 9);
    const q = entre(h, 3, 15);
    return k * q <= 100 ? { k, q } : null;
  });
  const N = k * q;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-36', 'Résolution de problèmes'), valeurs: [objets, N, k], consigne,
    enonce: `Bacoti range ${N} ${objets} en ${k} paquets égaux. Combien y a-t-il ${objetsDe(objets)} dans chaque paquet ?`,
    indice: `Partage ${N} en ${k} parts égales.`, explication: `${N} ÷ ${k} = ${q}, car ${k} × ${q} = ${N}.`, verification: `${k} × ${q} = ${N}`,
  };
  return saisieCM2(o, c, String(q));
}

function pbEcart1(h: Hasard, o: Origine): Exercice {
  const moins = chance(h);
  const { a, p } = tirerTel(() => {
    const a = entre(h, 120, 900);
    const p = ajoutsProches(h);
    return p < 8 || (moins && a - p < 100) ? null : { a, p };
  });
  const r = moins ? a - p : a + p;
  const pp = Math.ceil(p / 10) * 10;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-35', 'Résolution de problèmes'), valeurs: [a, p, moins ? 'moins' : 'plus'], consigne,
    enonce: `Hier, ${a} personnes sont venues au concert de Bacoti. Aujourd'hui, il y en a ${p} de ${moins ? 'moins' : 'plus'}. Combien de personnes sont venues aujourd'hui ?`,
    indice: `${p}, c'est presque ${pp}.`, explication: `${a} ${moins ? '−' : '+'} ${p} = ${r}.`, verification: `${a} ${moins ? '−' : '+'} ${p} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function pbFois(h: Hasard, o: Origine): Exercice {
  const objets = parmi(h, SANS_PLACES);
  const { a, k } = tirerTel(() => {
    const a = entre(h, 3, 12);
    const k = entre(h, 2, 9);
    return a * k <= 100 ? { a, k } : null;
  });
  const r = a * k;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Résolution de problèmes'), valeurs: [objets, a, k], consigne,
    enonce: `{prenom} a ${a} ${objets}. Bacoti en a ${k} fois plus. Combien Bacoti a-t-il ${objetsDe(objets)} ?`,
    indice: `${k} fois plus : on multiplie.`, explication: `${a} × ${k} = ${r}.`, verification: `${a} × ${k} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

const FRACTIONS_DONNEES: Record<number, string> = { 2: 'la moitié', 3: 'le tiers', 4: 'le quart', 10: 'le dixième' };

function pbPart(h: Hasard, o: Origine): Exercice {
  const objets = parmi(h, SANS_PLACES);
  const b = parmi(h, [2, 3, 4, 10]);
  const N = b * entre(h, Math.ceil(12 / b), Math.floor(100 / b));
  const r = N / b;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-17', 'Résolution de problèmes'), valeurs: [objets, b, N], consigne,
    enonce: `Bacoti a ${N} ${objets}. Il en donne ${FRACTIONS_DONNEES[b]} à ses musiciens. Combien en donne-t-il ?`,
    indice: `${maj(FRACTIONS_DONNEES[b])} : on partage en ${b}.`, explication: `${N} ÷ ${b} = ${r}.`, verification: `${N} ÷ ${b} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

/** Prix en dixièmes d'euro : 2 € → 20, 2,5 € → 25. */
function prixDixiemes(h: Hasard, entiers: [number, number], decimaux: number[]): number {
  return chance(h) ? 10 * entre(h, entiers[0], entiers[1]) : parmi(h, decimaux);
}

function pb2Rendu(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const objets = parmi(h, OBJETS);
  const { n, p10, B } = tirerTel(() => {
    const n = entre(h, 2, 6);
    const p10 = prixDixiemes(h, [2, 9], [15, 25, 35, 45]);
    const B = parmi(h, [10, 20, 50]);
    return B * 10 > n * p10 && n * p10 <= 500 ? { n, p10, B } : null;
  });
  const total = n * p10;
  const r10 = B * 10 - total;
  const [p, t, r] = [decimal(p10, 1), decimal(total, 1), decimal(r10, 1)];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-35', 'Résolution de problèmes'), valeurs: [objets, n, p, B], consigne,
    enonce: agencer(h, `${perso} achète ${n} ${objets} à ${p} € ${lUn(objets)} et paie avec un billet de ${B} €.`, donneeInutile(h), 'Combien d\'euros doit-on rendre ?'),
    indice: 'D\'abord le prix total, ensuite la monnaie.', explication: `${n} × ${p} = ${t} € ; ${B} − ${t} = ${r} €.`,
    verification: `${B} − ${n} × ${p} = ${r}`,
  };
  return saisie(o, c, r, [...new Set(ecrituresEuros(r10 * 10, true).flatMap((e) => ecrituresDe([e])))], 'chiffres');
}

function pb2Ecart(h: Hasard, o: Origine): Exercice {
  const { T, e } = tirerTel(() => {
    const T = entre(h, 20, 100);
    const e = entre(h, 2, 30);
    return e < T && (T - e) % 2 === 0 ? { T, e } : null;
  });
  const r = (T - e) / 2;
  const candidats = [decimal(T * 5, 1), decimal((T + e) * 5, 1), String(T - e)];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Résolution de problèmes'), valeurs: [T, e], consigne,
    enonce: agencer(h, `{prenom} et Bacoti ont ${T} € à eux deux. Bacoti a ${e} € de plus que {prenom}.`,
      donneeInutile(h, [r, ...candidats.map((v) => Number(v.replace(',', '.'))), ...secours(r, 0).map(Number)]), 'Combien d\'euros a {prenom} ?'),
    indice: `Sans les ${e} € de plus de Bacoti, les deux auraient la même somme.`,
    explication: `${T} − ${e} = ${T - e} ; ${T - e} ÷ 2 = ${r}.`, verification: `${r} + ${r + e} = ${T}`,
  };
  return qcmCM2(h, o, c, String(r), candidats, secours(r, 0));
}

function pb2FoisTotal(h: Hasard, o: Origine): Exercice {
  const { k, m } = tirerTel(() => {
    const k = entre(h, 2, 5);
    const m = k * entre(h, 2, 13);
    return m >= 6 && m <= 40 && (k + 1) * m <= 200 ? { k, m } : null;
  });
  const T = (k + 1) * m;
  const candidats = [T / k, k * m, T - k];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Résolution de problèmes'), valeurs: [k, T], consigne,
    enonce: agencer(h, `Une guitare coûte ${k} fois plus cher qu'un micro. Ensemble, ils coûtent ${T} €.`,
      donneeInutile(h, [m, ...candidats, ...secours(m, 0).map(Number)]), 'Combien coûte le micro ?'),
    indice: `Le micro, c'est 1 part ; la guitare, ${k} parts. Combien de parts en tout ?`,
    explication: `1 + ${k} = ${k + 1} parts ; ${T} ÷ ${k + 1} = ${m} €.`, verification: `${m} + ${k} × ${m} = ${T}`,
  };
  return qcmCM2(h, o, c, String(m), candidats.map(String), secours(m, 0));
}

const PRIX_ACHAT2 = [2, 3, 4, 5, 6, 7, 8, 9].map((v) => v * 10).concat([12, 15, 25, 35]);

function pb2Achat2(h: Hasard, o: Origine): Exercice {
  const { n1, n2, p1, p2, o1, o2 } = tirerTel(() => {
    const [o1, o2] = [parmi(h, OBJETS), parmi(h, OBJETS)];
    const [n1, n2] = [entre(h, 2, 5), entre(h, 2, 5)];
    const [p1, p2] = [parmi(h, PRIX_ACHAT2), parmi(h, PRIX_ACHAT2)];
    return o1 !== o2 && n1 * p1 + n2 * p2 <= 1000 ? { n1, n2, p1, p2, o1, o2 } : null;
  });
  const [a, b] = [n1 * p1, n2 * p2];
  const r10 = a + b;
  const [t1, t2] = [decimal(p1, 1), decimal(p2, 1)];
  const c: Champs = {
    ...reperes(o, 'CM2-MA-37', 'Résolution de problèmes'), valeurs: [o1, n1, t1, o2, n2, t2], consigne,
    enonce: agencer(h, `Bacoti achète ${n1} ${o1} à ${t1} € ${lUn(o1)} et ${n2} ${o2} à ${t2} € ${lUn(o2)}.`, donneeInutile(h), 'Combien paie-t-il en tout ?'),
    indice: 'Calcule chaque achat, puis ajoute.',
    explication: `${n1} × ${t1} = ${decimal(a, 1)} ; ${n2} × ${t2} = ${decimal(b, 1)} ; ${decimal(a, 1)} + ${decimal(b, 1)} = ${decimal(r10, 1)} €.`,
    verification: `${n1} × ${t1} + ${n2} × ${t2} = ${decimal(r10, 1)}`,
  };
  return saisie(o, c, decimal(r10, 1), ecrituresDe(ecrituresEuros(r10 * 10, true)), 'chiffres');
}

function pb2Reste(h: Hasard, o: Origine): Exercice {
  const { N, a, b } = tirerTel(() => {
    const b = parmi(h, [3, 4, 5, 10]);
    const a = entre(h, 2, b - 1);
    const N = b * entre(h, Math.ceil(20 / b), Math.floor(100 / b));
    return pgcd(a, b) === 1 ? { N, a, b } : null;
  });
  const vendus = (N / b) * a;
  const r = N - vendus;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-37', 'Résolution de problèmes'), valeurs: [N, a, b], consigne,
    enonce: agencer(h, `Bacoti a ${N} billets de concert. Il en vend les ${a}/${b}.`, donneeInutile(h), 'Combien de billets lui reste-t-il ?'),
    indice: 'Cherche combien il en vend, puis ce qui reste.',
    explication: `${N} ÷ ${b} × ${a} = ${vendus} vendus ; ${N} − ${vendus} = ${r}.`, verification: `${N} − ${vendus} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function pbfRemise(h: Hasard, o: Origine): Exercice {
  const t = parmi(h, [10, 20, 25, 50]);
  const P = tirerTel(() => { const v = entre(h, 20, 120); return (v * t) % 100 === 0 ? v : null; });
  const remise = (P * t) / 100;
  const r = P - remise;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Pourcentages'), valeurs: [P, t], consigne,
    enonce: `Un casque de Bacoti coûte ${P} €. Il est soldé à −${t} %. Quel est son nouveau prix, en euros ?`,
    indice: 'Calcule d\'abord la remise.', explication: `${t} % de ${P} = ${remise} € ; ${P} − ${remise} = ${r} €.`, verification: `${P} − ${P} × ${t} ÷ 100 = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

function pbfUnite(h: Hasard, o: Origine): Exercice {
  const objets = parmi(h, SANS_PLACES);
  const { a, b, u } = tirerTel(() => {
    const a = entre(h, 2, 9);
    const b = entre(h, 2, 9);
    return pgcd(a, b) === 1 ? { a, b, u: entre(h, 2, 9) } : null;
  });
  const r = b * u;
  const c: Champs = {
    ...reperes(o, 'CM2-MA-38', 'Proportionnalité'), valeurs: [objets, a, b, u], consigne,
    enonce: `${a} ${objets} coûtent ${a * u} €. Combien coûtent ${b} ${objets} ?`,
    indice: 'Cherche d\'abord le prix d\'un seul.', explication: `${a * u} ÷ ${a} = ${u} € ${lUn(objets)} ; ${b} × ${u} = ${r} €.`, verification: `${a * u} ÷ ${a} × ${b} = ${r}`,
  };
  return saisieCM2(o, c, String(r));
}

export const catalogueCM2: Catalogue = {
  normal: [
    { code: 'TABLES', fabrique: tables }, { code: 'DOUBLE', fabrique: doubles }, { code: 'MOITIE', fabrique: moities },
    { code: 'FRACDEC', fabrique: fracDec }, { code: 'FRACDEC-INV', fabrique: fracDecInverse }, { code: 'FRACREL', fabrique: fracRel },
    { code: 'FRACQ', fabrique: fracQ }, { code: 'DECENT', fabrique: decEnt }, { code: 'COMPL', fabrique: compl },
    { code: 'PLUS9', fabrique: plus9 }, { code: 'X10', fabrique: x10 }, { code: 'PRODDIZ', fabrique: prodDiz },
    { code: 'DIV48', fabrique: div48 }, { code: 'X5', fabrique: x5 }, { code: 'DECADD', fabrique: decAdd },
    { code: 'DISTRIB', fabrique: distrib }, { code: 'MOITDEC', fabrique: moitDec },
    { code: 'PB-ACHAT', probleme: true, fabrique: pbAchat }, { code: 'PB-PARTAGE', probleme: true, fabrique: pbPartage },
    { code: 'PB-ECART1', probleme: true, fabrique: pbEcart1 }, { code: 'PB-FOIS', probleme: true, fabrique: pbFois },
    { code: 'PB-PART', probleme: true, fabrique: pbPart },
  ],
  bouillant: [
    { code: 'X10', fabrique: x10 }, { code: 'X10PIEGE', fabrique: x10Piege }, { code: 'PRODDIZ', fabrique: prodDiz },
    { code: 'DIV48', fabrique: div48 }, { code: 'X5', fabrique: x5 }, { code: 'DECADD', fabrique: decAdd },
    { code: 'DISTRIB', fabrique: distrib }, { code: 'MOITDEC', fabrique: moitDec }, { code: 'COMPL', fabrique: compl },
    { code: 'PLUS9', fabrique: plus9 }, { code: 'QUART', fabrique: quart }, { code: 'FRACQ', fabrique: fracQ },
    { code: 'PARENTH', fabrique: parenth },
    { code: 'PB2-RENDU', probleme: true, fabrique: pb2Rendu }, { code: 'PB2-ECART', probleme: true, fabrique: pb2Ecart },
    { code: 'PB2-FOISTOTAL', probleme: true, fabrique: pb2FoisTotal }, { code: 'PB2-ACHAT2', probleme: true, fabrique: pb2Achat2 },
    { code: 'PB2-RESTE', probleme: true, fabrique: pb2Reste },
  ],
  feu: [
    { code: 'X01', fabrique: x01 }, { code: 'PRODDEC', fabrique: prodDec }, { code: 'POURC', fabrique: pourc },
    { code: 'ARRONDI', fabrique: arrondi }, { code: 'ARRONDIFRAC', fabrique: arrondiFrac },
    { code: 'PBF-REMISE', probleme: true, fabrique: pbfRemise }, { code: 'PBF-UNITE', probleme: true, fabrique: pbfUnite },
  ],
};
