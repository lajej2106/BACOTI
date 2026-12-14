// Générateurs de l'échauffement (et des plateaux « générables ») : une question complète au format des banques.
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
const FAMILLE_DU_NIVEAU: Record<Niveau, Famille> = {
  cp: 'cp', ce1: 'cp', ce2: 'cp', cm1: 'cm2', cm2: 'cm2', '6e': 'cm2', '5e': '3e', '4e': '3e', '3e': '3e',
};

/** Part des petits problèmes dans une séance : environ 1 question sur 5 (4 calculs pour 1 problème). */
const PART_DES_PROBLEMES = 0.2;

/** Codes des générateurs d'un niveau à une intensité. */
export function codesGenerateurs(niveau: Niveau, intensite: Intensite): string[] {
  return CATALOGUES[FAMILLE_DU_NIVEAU[niveau]][intensite].map((g) => g.code);
}

/**
 * Une question complète : tirée au hasard parmi les générateurs de l'intensité (environ 1 problème pour 4 calculs),
 * ou produite par le générateur `code`. Tout le hasard vient de `hasard` (une fonction qui rend un réel de 0 à 1).
 */
export function genererQuestion(niveau: Niveau, intensite: Intensite, hasard: Hasard, code?: string): Exercice {
  const famille = FAMILLE_DU_NIVEAU[niveau];
  const liste = CATALOGUES[famille][intensite];
  const generateur: Generateur | undefined = code === undefined ? choisir(liste, hasard) : liste.find((g) => g.code === code);
  if (!generateur) throw new Error(`Générateur inconnu : ${code} (${niveau}, ${intensite})`);
  return generateur.fabrique(hasard, { famille, intensite, code: generateur.code, probleme: generateur.probleme === true });
}

function choisir(liste: Generateur[], hasard: Hasard): Generateur {
  const problemes = liste.filter((g) => g.probleme);
  const calculs = liste.filter((g) => !g.probleme);
  return parmi(hasard, chance(hasard, PART_DES_PROBLEMES) && problemes.length > 0 ? problemes : calculs);
}
