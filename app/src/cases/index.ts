// Table type d'exercice -> case qui l'affiche. Chaque case suit le même contrat (docs/archi/format-banques.md).

import type { Exercice, ReponsesParType } from '../jeu/banque';
import * as corriger from './corriger';
import * as dictee from './dictee';
import * as ecouter from './ecouter';
import * as geometrie from './geometrie/geometrie';
import * as lire from './lire';
import * as oral from './oral';
import * as paires from './paires';
import * as placer from './placer';
import * as qcm from './qcm';
import * as ranger from './ranger';
import * as saisie from './saisie';
import * as trier from './trier';
import * as trous from './trous';
import * as vraiFaux from './vrai-faux';

type TypeCase = Exercice['type'];
export type Reponse = ReponsesParType[TypeCase];

type Afficheur<T extends TypeCase> = (
  zone: HTMLElement,
  exercice: Extract<Exercice, { type: T }>,
  options: { onReponse(reponse: ReponsesParType[T]): void },
) => () => void;

const CASES: { [T in TypeCase]: Afficheur<T> } = {
  'qcm': qcm.afficher,
  'vrai-faux': vraiFaux.afficher,
  'trier': trier.afficher,
  'ranger': ranger.afficher,
  'paires': paires.afficher,
  'saisie': saisie.afficher,
  'dictee': dictee.afficher,
  'ecouter': ecouter.afficher,
  'placer': placer.afficher,
  'trous': trous.afficher,
  'corriger': corriger.afficher,
  'geometrie': geometrie.afficher,
  'lire': lire.afficher,
  'oral': oral.afficher,
};

/** Affiche la case du type de l'exercice ; renvoie son nettoyage. */
export function afficherCase(zone: HTMLElement, exercice: Exercice, onReponse: (reponse: Reponse) => void): () => void {
  const afficher = CASES[exercice.type] as Afficheur<TypeCase>;
  return afficher(zone, exercice as never, { onReponse });
}
