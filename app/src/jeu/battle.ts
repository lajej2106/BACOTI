// Battle (duel en famille) : règles pures. Deux joueurs sur le même appareil, 5 questions chacun, tour à tour.
import { NIVEAUX } from '../donnees/modele';
import type { Niveau } from './banque';

/** Questions posées à chaque joueur. */
export const MANCHES = 5;

/** Avec handicap, le plus jeune a ce coefficient de temps en plus (1,5 : une question de 15 s en laisse 23). */
export const COEF_PLUS_JEUNE = 1.5;

export type Joueur = 0 | 1;

export interface ReglesJoueur {
  /** Classe des questions que reçoit ce joueur. */
  niveau: Niveau;
  /** Coefficient sur le temps de chaque question. */
  coefChrono: number;
}

/** Joueur 1, joueur 2, joueur 1… : `MANCHES` tours chacun. */
export function ordreDesTours(manches = MANCHES): Joueur[] {
  return Array.from({ length: manches * 2 }, (_, i) => (i % 2) as Joueur);
}

/**
 * Sans handicap : les deux reçoivent les questions de la classe la plus haute, au même temps.
 * Avec handicap : chacun reçoit les questions de sa classe, et le plus jeune a plus de temps (rien si même classe).
 */
export function reglesDesJoueurs(classes: [Niveau, Niveau], handicap: boolean): [ReglesJoueur, ReglesJoueur] {
  const rangs = classes.map((c) => NIVEAUX.indexOf(c));
  if (!handicap) {
    const haute = classes[rangs[0] >= rangs[1] ? 0 : 1];
    return [{ niveau: haute, coefChrono: 1 }, { niveau: haute, coefChrono: 1 }];
  }
  const coef = (joueur: Joueur) => (rangs[joueur] < rangs[1 - joueur] ? COEF_PLUS_JEUNE : 1);
  return [{ niveau: classes[0], coefChrono: coef(0) }, { niveau: classes[1], coefChrono: coef(1) }];
}

/** Temps d'une question (secondes) une fois le coefficient appliqué ; `undefined` : pas de chrono. */
export function chronoDuTour(secondes: number | undefined, coefChrono: number): number | undefined {
  return secondes === undefined ? undefined : Math.round(secondes * coefChrono);
}

/** Le joueur qui a le plus de points, ou `null` en cas d'égalité. */
export function vainqueur(scores: [number, number]): Joueur | null {
  if (scores[0] === scores[1]) return null;
  return scores[0] > scores[1] ? 0 : 1;
}
