// Outils communs des générateurs d'échauffement : hasard, nombres, écritures acceptées, construction d'un exercice.
import type { Exercice, Intensite, Qcm, Saisie } from '../banque';

export type Hasard = () => number;
export type Famille = 'cp' | 'cm2' | '3e';

export interface Origine { famille: Famille; intensite: Intensite; code: string; probleme: boolean }
export type Fabrique = (hasard: Hasard, origine: Origine) => Exercice;
export interface Generateur { code: string; probleme?: boolean; fabrique: Fabrique }
export type Catalogue = Record<Intensite, Generateur[]>;

// ---------- Hasard : tout passe par la fonction `hasard` reçue ----------

const rang = (hasard: Hasard, n: number) => Math.min(n - 1, Math.floor(hasard() * n));
/** Entier de `min` à `max`, bornes incluses. */
export const entre = (hasard: Hasard, min: number, max: number) => min + rang(hasard, max - min + 1);
export const parmi = <T>(hasard: Hasard, liste: readonly T[]): T => liste[rang(hasard, liste.length)];
export const chance = (hasard: Hasard, proba = 0.5) => hasard() < proba;

export function melanger<T>(hasard: Hasard, liste: readonly T[]): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = rang(hasard, i + 1);
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** Refait `tirage` jusqu'à obtenir une valeur (null = tirage écarté par une exclusion). */
export function tirerTel<T>(tirage: () => T | null): T {
  for (let essai = 0; essai < 10_000; essai++) {
    const valeur = tirage();
    if (valeur !== null) return valeur;
  }
  throw new Error('Aucun tirage valide : plages incohérentes ou hasard constant');
}

// ---------- Petits outils de texte et de calcul ----------

export const MOINS = '−';
export const maj = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);
export const pgcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : pgcd(b, a % b));
/** « de » ou « d' » devant un mot (« Combien d'images », « Combien de billes »). */
export const de = (mot: string) => (/^[aeiouyéèê]/i.test(mot) ? "d'" : 'de ');
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
export const repeter = (n: number, valeur: number | string, separateur = ' + ') => Array(n).fill(valeur).join(separateur);

/** Chiffres groupés par 3 depuis la droite, séparés par une espace. */
export const groupes = (chiffres: string) => chiffres.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/**
 * Texte d'un nombre entier `n` exprimé en 10^-k (n = 37, k = 1 donne « 3,7 ») : virgule, « − », pas de zéro final.
 * Espace des milliers à partir de `seuil` ; `decimalesGroupees` groupe aussi la partie décimale (« 0,000 52 »).
 */
export function decimal(n: number, k = 0, seuil = 1000, decimalesGroupees = false): string {
  const chiffres = String(Math.abs(n)).padStart(k + 1, '0');
  const entier = chiffres.slice(0, chiffres.length - k);
  let reste = chiffres.slice(chiffres.length - k).replace(/0+$/, '');
  if (decimalesGroupees) reste = reste.replace(/(\d{3})(?=\d)/g, '$1 ');
  const partieEntiere = Number(entier) >= seuil ? groupes(entier) : entier;
  const texte = reste === '' ? partieEntiere : `${partieEntiere},${reste}`;
  return n < 0 ? `${MOINS}${texte}` : texte;
}
export const entierTexte = (n: number, seuil = 1000) => decimal(n, 0, seuil);

/** Nombre de chiffres utiles après la virgule de n exprimé en 10^-k. */
export function decimalesUtiles(n: number, k: number): number {
  let reste = k;
  let v = Math.abs(n);
  while (reste > 0 && v % 10 === 0) { v /= 10; reste--; }
  return reste;
}

/** Clé de comparaison de deux écritures numériques ou fractionnaires (« 0,5 » = « 1/2 » = « 0,50 »). */
export function cleValeur(texte: string): string {
  const net = texte.replace(/[\s€]/g, '').replace(MOINS, '-').replace(',', '.');
  const [p, q] = net.split('/').map(Number);
  const n = net.includes('/') ? p / q : Number(net);
  return Number.isNaN(n) ? net : n.toFixed(9);
}

// ---------- Fractions ----------

export interface Frac { p: number; q: number }
export function frac(p: number, q: number): Frac {
  const g = pgcd(p, q) || 1;
  const signe = q < 0 ? -1 : 1;
  return { p: (signe * p) / g, q: (signe * q) / g };
}
export const fracPlus = (a: Frac, b: Frac) => frac(a.p * b.q + b.p * a.q, a.q * b.q);
export const fracMoins = (a: Frac, b: Frac) => frac(a.p * b.q - b.p * a.q, a.q * b.q);
export const fracFois = (a: Frac, b: Frac) => frac(a.p * b.p, a.q * b.q);
export const fracDiv = (a: Frac, b: Frac) => frac(a.p * b.q, a.q * b.p);
export const texteFrac = (f: Frac) =>
  f.q === 1 ? entierTexte(f.p, 10_000) : `${f.p < 0 ? MOINS : ''}${Math.abs(f.p)}/${f.q}`;

/** Valeur décimale exacte d'une fraction dont le dénominateur n'a que 2 et 5 pour facteurs premiers, sinon null. */
export function decimalExact(f: Frac): string | null {
  let q = f.q;
  while (q % 2 === 0) q /= 2;
  while (q % 5 === 0) q /= 5;
  if (q !== 1) return null;
  let k = 1;
  while ((Math.abs(f.p) * 10 ** k) % f.q !== 0) k++;
  return decimal((f.p * 10 ** k) / f.q, k, 10_000);
}

// ---------- Écritures acceptées ----------

/**
 * Toutes les écritures d'un nombre : « − » et « - », virgule et point, avec et sans espace des milliers
 * (à partir de `seuil` pour la partie entière).
 */
export function ecritures(texte: string, seuil = 1000): string[] {
  const brut = texte.replace(/\s/g, '');
  const negatif = brut.startsWith(MOINS) || brut.startsWith('-');
  const [entier, decimales] = brut.replace(/^[−-]/, '').split(',');
  const espaces = Number(entier) >= seuil ? [false, true] : [false];
  const resultats = new Set<string>();
  for (const signe of negatif ? [MOINS, '-'] : ['']) {
    for (const point of decimales === undefined ? [''] : [',', '.']) {
      for (const espace of espaces) {
        resultats.add(`${signe}${espace ? groupes(entier) : entier}${decimales === undefined ? '' : point + decimales}`);
      }
    }
  }
  return [...resultats];
}

export const ecrituresDe = (textes: string[], seuil = 1000) => [...new Set(textes.flatMap((t) => ecritures(t, seuil)))];

/** Montant en euros (sommes en centimes) : « 15 », « 15,00 », « 7,5 », « 7,50 »… ; `zeroUnChiffre` ajoute « 15,0 ». */
export function ecrituresEuros(centimes: number, zeroUnChiffre = false): string[] {
  const euros = Math.floor(centimes / 100);
  const cts = centimes % 100;
  if (cts === 0) {
    return [String(euros), `${euros},00`, `${euros}.00`, ...(zeroUnChiffre ? [`${euros},0`, `${euros}.0`] : [])];
  }
  const dixiemes = cts / 10;
  if (cts % 10 === 0) return [`${euros},${dixiemes}`, `${euros}.${dixiemes}`, `${euros},${dixiemes}0`, `${euros}.${dixiemes}0`];
  const deux = String(cts).padStart(2, '0');
  return [`${euros},${deux}`, `${euros}.${deux}`];
}

// ---------- Choix d'un QCM ----------

/**
 * La bonne réponse suivie de 3 distracteurs : les `candidats` dans l'ordre, puis les `secours`, en écartant ce qui
 * est refusé par `admis`, égal à la bonne réponse (même `cle`) ou déjà pris.
 */
export function choisirChoix<T>(
  bonne: T, candidats: readonly T[], secours: readonly T[],
  cle: (valeur: T) => string = String, admis: (valeur: T) => boolean = () => true,
): T[] {
  const choix = [bonne];
  const vus = new Set([cle(bonne)]);
  for (const candidat of [...candidats, ...secours]) {
    if (choix.length === 4) break;
    if (!admis(candidat) || vus.has(cle(candidat))) continue;
    vus.add(cle(candidat));
    choix.push(candidat);
  }
  if (choix.length < 4) throw new Error(`Pas assez de distracteurs pour ${String(bonne)}`);
  return choix;
}

// ---------- Construction d'un exercice ----------

/** Chronos de calcul par niveau et intensité ; un petit problème a le double. */
const CHRONOS: Record<Famille, Record<Intensite, number>> = {
  cp: { normal: 20, bouillant: 10, feu: 6 },
  cm2: { normal: 15, bouillant: 7, feu: 4 },
  '3e': { normal: 15, bouillant: 7, feu: 4 },
};

export interface Champs {
  /** Valeurs de la question, dans l'ordre affiché : elles forment la fin de l'`id`. */
  valeurs: (string | number)[];
  attendu: string; source: string; notion?: string;
  consigne: string; consigneOrale?: string; enonce: string;
  indice: string; explication: string; verification: string;
}

/** Niveau écrit dans l'`id` (ECH-CP-TABLES-…). */
const NIVEAU_ID: Record<Famille, string> = { cp: 'CP', cm2: 'CM2', '3e': '3E' };
const SYMBOLES: Record<string, string> = { '+': 'p', '×': 'x', '÷': 'd', '=': 'e', '/': 's', '…': 'q', '?': 'x', '(': '', ')': '', '²': '2', '≤': 'le', '≥': 'ge', '<': 'lt', '>': 'gt' };
/** Un élément de l'`id` : espaces retirés, virgule en point, symboles en lettres. */
const jeton = (valeur: string | number) =>
  String(valeur).replace(/\s/g, '').replace(',', '.').replace(MOINS, '-').replace(/[^\w.-]/gu, (c) => SYMBOLES[c] ?? '_');

function commun(o: Origine, c: Champs) {
  return {
    id: `ECH-${NIVEAU_ID[o.famille]}-${o.code}-${c.valeurs.map(jeton).join('-')}`,
    intensite: o.intensite,
    attendu: c.attendu,
    source: c.source,
    ...(c.notion ? { notionSuperieure: c.notion } : {}),
    consigne: c.consigne,
    ...(c.consigneOrale ? { consigneOrale: c.consigneOrale } : {}),
    enonce: c.enonce,
    indice: c.indice,
    explication: c.explication,
    verification: c.verification,
    chronoSecondes: CHRONOS[o.famille][o.intensite] * (o.probleme ? 2 : 1),
    statut: 'relu' as const,
  };
}

export function saisie(
  o: Origine, c: Champs, reponse: string, reponsesAcceptees: string[], clavier: Saisie['clavier'],
): Saisie {
  return { ...commun(o, c), type: 'saisie', reponse, reponsesAcceptees, clavier };
}

export function qcm(o: Origine, c: Champs, reponse: string, choix: string[]): Qcm {
  return { ...commun(o, c), type: 'qcm', choix, reponse };
}

/** Clavier d'une réponse de collège : `calcul` dès qu'elle contient `/`, `x` ou `=`. */
export const clavierCollege = (reponse: string): Saisie['clavier'] => (/[/x=]/.test(reponse) ? 'calcul' : 'chiffres');
