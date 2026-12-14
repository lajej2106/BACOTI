// Pont vers les générateurs (code de production) : tirages à graine fixe.
import type { Exercice, Intensite, Niveau, Qcm, Saisie } from '../../src/jeu/banque';
import { codesGenerateurs, genererQuestion } from '../../src/jeu/generateurs';
import { graine, TIRAGES, type NiveauGen } from './outils';

export function tirages(niveau: NiveauGen, intensite: Intensite, code: string, n = TIRAGES): Exercice[] {
  const hasard = graine(`${niveau}/${intensite}/${code}`);
  return Array.from({ length: n }, () => genererQuestion(niveau as Niveau, intensite, hasard, code));
}

export function codes(niveau: NiveauGen, intensite: Intensite): string[] {
  return codesGenerateurs(niveau as Niveau, intensite);
}

export const saisie = (e: Exercice): Saisie => e as Saisie;
export const qcm = (e: Exercice): Qcm => e as Qcm;
export { genererQuestion };
