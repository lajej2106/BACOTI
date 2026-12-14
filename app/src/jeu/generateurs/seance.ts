// Déroulé adaptatif d'une séance d'échauffement : l'intensité monte et descend selon les réponses.
import type { Intensite } from '../banque';

/** Justes d'affilée qui font monter d'une intensité (sauf en Feu). */
export const JUSTES_POUR_MONTER = 4;
/** Fausses d'affilée (ou temps écoulé) qui font descendre d'une intensité (sauf en Normal). */
export const FAUSSES_POUR_DESCENDRE = 2;

const ORDRE: Intensite[] = ['normal', 'bouillant', 'feu'];

export interface EtatSeance {
  intensite: Intensite;
  justesDAffilee: number;
  faussesDAffilee: number;
}

/** Début de séance : l'intensité où s'est terminée la dernière, Normal le premier jour. */
export function etatInitial(derniereIntensite: Intensite = 'normal'): EtatSeance {
  return { intensite: derniereIntensite, justesDAffilee: 0, faussesDAffilee: 0 };
}

/** État après une réponse ; une fausse réponse ou un temps écoulé se passe avec `juste = false`. */
export function apresReponse(etat: EtatSeance, juste: boolean): EtatSeance {
  const rang = ORDRE.indexOf(etat.intensite);
  if (juste) {
    const justes = etat.justesDAffilee + 1;
    if (justes >= JUSTES_POUR_MONTER && rang < ORDRE.length - 1) return etatInitial(ORDRE[rang + 1]);
    return { intensite: etat.intensite, justesDAffilee: justes, faussesDAffilee: 0 };
  }
  const fausses = etat.faussesDAffilee + 1;
  if (fausses >= FAUSSES_POUR_DESCENDRE && rang > 0) return etatInitial(ORDRE[rang - 1]);
  return { intensite: etat.intensite, justesDAffilee: 0, faussesDAffilee: fausses };
}
