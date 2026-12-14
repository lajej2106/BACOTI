// Générateurs de l'échauffement (et des plateaux « générables ») : une question complète au format des banques.
import { NIVEAUX } from '../../donnees/modele';
import type { Exercice, Intensite, Niveau } from '../banque';
import { catalogue3e } from './3e';
import { catalogueCM2 } from './cm2';
import { chance, parmi, type Catalogue, type Famille, type Generateur, type Hasard } from './commun';
import { catalogueCP } from './cp';

const CATALOGUES: Record<Famille, Catalogue> = { cp: catalogueCP, cm2: catalogueCM2, '3e': catalogue3e };

/**
 * Seuls le CP, le CM2 et la 3e ont des générateurs décrits. Choix provisoire : les autres niveaux utilisent
 * le niveau documenté le plus proche (CE1 et CE2 comme le CP ; CM1 et 6e comme le CM2 ; 5e et 4e comme la 3e).
 */
export const FAMILLE_DU_NIVEAU: Record<Niveau, Famille> = {
  cp: 'cp', ce1: 'cp', ce2: 'cp', cm1: 'cm2', cm2: 'cm2', '6e': 'cm2', '5e': '3e', '4e': '3e', '3e': '3e',
};

/** Part des petits problèmes dans une séance : environ 1 question sur 5 (4 calculs pour 1 problème). */
const PART_DES_PROBLEMES = 0.2;
/** Nombre de tirages avant d'accepter une question déjà vue (il y a toujours assez de variété en pratique). */
const INTENSITES: Intensite[] = ['normal', 'bouillant', 'feu'];
const ESSAIS_MAX = 50;

/** Ce qu'une séance veut éviter : le code de la question précédente et les questions déjà posées. */
export interface Eviter { code?: string; ids?: ReadonlySet<string> }

/** Codes des générateurs d'un niveau à une intensité. */
export function codesGenerateurs(niveau: Niveau, intensite: Intensite): string[] {
  return CATALOGUES[FAMILLE_DU_NIVEAU[niveau]][intensite].map((g) => g.code);
}

/**
 * Une question complète pour un enfant de la classe `niveau` : tirée au hasard parmi les générateurs de
 * l'intensité (environ 1 problème pour 4 calculs), ou produite par le générateur `code`. Tout le hasard vient de
 * `hasard` (une fonction qui rend un réel de 0 à 1).
 * `eviter` : jamais le même code que `eviter.code` (sauf s'il n'y en a qu'un) ni un `id` de `eviter.ids`
 * (après 50 tirages sans succès, la dernière question est rendue).
 */
export function genererQuestion(niveau: Niveau, intensite: Intensite, hasard: Hasard, code?: string, eviter?: Eviter): Exercice {
  const famille = FAMILLE_DU_NIVEAU[niveau];
  const liste = CATALOGUES[famille][intensite];
  let exercice: Exercice | undefined;
  for (let essai = 0; essai < ESSAIS_MAX; essai++) {
    const generateur: Generateur | undefined = code === undefined ? choisir(liste, hasard, eviter?.code) : liste.find((g) => g.code === code);
    if (!generateur) throw new Error(`Générateur inconnu : ${code} (${niveau}, ${intensite})`);
    exercice = generateur.fabrique(hasard, { famille, intensite, code: generateur.code, probleme: generateur.probleme === true });
    if (!eviter?.ids?.has(exercice.id)) break;
  }
  return etiqueter(exercice!, niveau, famille);
}

function choisir(liste: Generateur[], hasard: Hasard, exclu?: string): Generateur {
  const permis = liste.filter((g) => g.code !== exclu);
  const sources = permis.length > 0 ? permis : liste;
  const problemes = sources.filter((g) => g.probleme);
  const calculs = sources.filter((g) => !g.probleme);
  const groupe = chance(hasard, PART_DES_PROBLEMES) ? problemes : calculs;
  return parmi(hasard, groupe.length > 0 ? groupe : sources);
}

/** Code du générateur d'une question (`ECH-<niveau>-<code>-<valeurs>`) ; les codes peuvent contenir un tiret. */
export function codeDe(question: Exercice): string | undefined {
  const [, niveau, ...suite] = question.id.split('-');
  const famille = (Object.keys(CATALOGUES) as Famille[]).find((f) => f.toUpperCase() === niveau);
  if (!famille) return undefined;
  const fin = suite.join('-');
  const codes = INTENSITES.flatMap((i) => CATALOGUES[famille][i].map((g) => g.code));
  return codes.filter((c) => fin.startsWith(`${c}-`)).sort((a, b) => b.length - a.length)[0];
}

// ---------- Étiquette « Notion de … » ----------

const NOM_CLASSE: Record<Niveau, string> = {
  cp: 'CP', ce1: 'CE1', ce2: 'CE2', cm1: 'CM1', cm2: 'CM2', '6e': '6e', '5e': '5e', '4e': '4e', '3e': '3e',
};
const CLASSE_DE_LA_FICHE: Record<Famille, Niveau> = { cp: 'cp', cm2: 'cm2', '3e': '3e' };
/** Rang d'une étiquette : l'ordre des classes, puis « 2de ». */
function rang(etiquette: string): number {
  const classe = NIVEAUX.find((n) => NOM_CLASSE[n] === etiquette);
  return classe ? NIVEAUX.indexOf(classe) : NIVEAUX.length;
}

/**
 * La notion supérieure se juge par rapport à la classe de l'enfant : une fiche d'une classe au-dessus (CM1 sur la fiche
 * du CM2) rend toute question « notion de <classe de la fiche> », ou la notion plus haute de la fiche si elle existe ;
 * une notion qui n'est pas au-dessus de la classe de l'enfant n'a pas d'étiquette.
 */
function etiqueter(exercice: Exercice, niveau: Niveau, famille: Famille): Exercice {
  const { notionSuperieure, ...reste } = exercice;
  const enfant = NIVEAUX.indexOf(niveau);
  const classeFiche = NOM_CLASSE[CLASSE_DE_LA_FICHE[famille]];
  const candidates = [notionSuperieure, rang(classeFiche) > enfant ? classeFiche : null].filter((e): e is string => !!e);
  const notion = candidates.filter((e) => rang(e) > enfant).sort((a, b) => rang(b) - rang(a))[0];
  return (notion ? { ...reste, notionSuperieure: notion } : reste) as Exercice;
}
