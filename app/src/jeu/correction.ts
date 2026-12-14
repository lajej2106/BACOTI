import { corrigerGeometrie } from '../cases/geometrie/correction';
import type { Exercice, ReponsesParType } from './banque';

/** Écart de calcul flottant toléré sur la droite graduée (0,1 + 0,2 ≠ 0,3 en JavaScript). */
const ECART_FLOTTANT = 1e-9;

/** Dit si la réponse donnée par la case est juste. */
export function corriger<E extends Exercice>(exercice: E, reponse: ReponsesParType[E['type']]): boolean {
  const ex: Exercice = exercice;
  switch (ex.type) {
    case 'qcm':
    case 'ecouter':
    case 'vrai-faux':
      return reponse === ex.reponse;
    case 'saisie':
    case 'dictee':
      return estAcceptee(reponse as string, ex.reponsesAcceptees);
    case 'trier': {
      const placement = reponse as ReponsesParType['trier'];
      return ex.cartes.every((carte) => placement[carte.texte] === carte.bac);
    }
    case 'ranger':
      return memesElements(reponse as string[], ex.ordre);
    case 'trous':
      return memesElements(reponse as string[], ex.reponses);
    case 'paires':
      return memesElements(
        (reponse as [string, string][]).map((paire) => JSON.stringify(paire)).sort(),
        ex.paires.map((paire) => JSON.stringify(paire)).sort(),
      );
    case 'placer':
      return Math.abs((reponse as number) - ex.reponse) <= (ex.tolerance ?? 0) + ECART_FLOTTANT;
    case 'corriger': {
      // Seule la dernière correction choisie pour un mot compte ; toucher un mot juste ne change rien.
      const corrections = new Map<string, string>();
      for (const touche of reponse as ReponsesParType['corriger']) corrections.set(touche.faux, touche.correction);
      return ex.fautes.every((faute) => corrections.get(faute.faux) === faute.correct);
    }
    case 'geometrie':
      return corrigerGeometrie(ex, reponse as ReponsesParType['geometrie']);
  }
}

function estAcceptee(saisie: string, acceptees: string[]): boolean {
  const propre = nettoyer(saisie);
  return acceptees.some((acceptee) => nettoyer(acceptee) === propre);
}

/** Retire les espaces en trop (début, fin, doublons) ; unifie l'encodage des accents et les apostrophes (’ → '). */
function nettoyer(texte: string): string {
  return texte.normalize('NFC').trim().replace(/\s+/g, ' ').replaceAll('’', "'");
}

function memesElements(donnes: string[], attendus: string[]): boolean {
  return donnes.length === attendus.length && attendus.every((attendu, i) => donnes[i] === attendu);
}
