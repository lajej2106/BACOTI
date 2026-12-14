import type { Intensite } from './banque';

/** Note minimale pour valider un plateau à chaque intensité. */
export const SEUILS_VALIDATION: Record<Intensite, number> = {
  normal: 12,
  bouillant: 18,
  feu: 12,
};

/**
 * Note sur 20, arrondie au demi-point le plus proche (un quart de point pile monte).
 * Une case résolue avec une aide compte dans les bonnes réponses comme les autres.
 */
export function noteSur20(bonnes: number, cases: number): number {
  if (cases <= 0) return 0;
  return Math.round((bonnes * 40) / cases) / 2;
}

/** Chaque intensité se valide seule : le résultat d'une intensité ne dit rien des autres. */
export function estValide(intensite: Intensite, note: number): boolean {
  return note >= SEUILS_VALIDATION[intensite];
}
