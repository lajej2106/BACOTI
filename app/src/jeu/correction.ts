import { corrigerGeometrie } from '../cases/geometrie/correction';
import type { Exercice, ReponsesParType } from './banque';

/** Part des mots à lire qu'il faut reconnaître quand la banque ne la donne pas. */
const SEUIL_LECTURE = 0.8;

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
    case 'lire': {
      const r = reponse as ReponsesParType['lire'];
      return 'declare' in r || partLue(ex.texteALire, r.transcription) >= (ex.seuil ?? SEUIL_LECTURE);
    }
    case 'oral': {
      const r = reponse as ReponsesParType['oral'];
      if ('saisie' in r) return estAcceptee(r.saisie, ex.reponsesAcceptees);
      const dits = mots(r.transcription);
      return ex.reponsesAcceptees.some((acceptee) => contientSuite(dits, mots(acceptee)));
    }
  }
}

/** Mots d'un texte dit, sans casse, sans accents ni ponctuation (« C'est l'éléphant ! » → c, est, l, elephant). */
function mots(texte: string): string[] {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Part des mots à lire retrouvés dans la transcription, dans l'ordre (plus longue sous-suite commune). */
function partLue(texteALire: string, transcription: string): number {
  const attendus = mots(texteALire);
  const dits = mots(transcription);
  if (attendus.length === 0) return 0;
  let ligne = new Array<number>(dits.length + 1).fill(0);
  for (const attendu of attendus) {
    const suivante = [0];
    for (let j = 0; j < dits.length; j++) {
      suivante.push(attendu === dits[j] ? ligne[j] + 1 : Math.max(ligne[j + 1], suivante[j]));
    }
    ligne = suivante;
  }
  return ligne[dits.length] / attendus.length;
}

/** Vrai si `groupe` apparaît tel quel, mots consécutifs, dans `dits`. */
function contientSuite(dits: string[], groupe: string[]): boolean {
  if (groupe.length === 0) return false;
  for (let i = 0; i + groupe.length <= dits.length; i++) {
    if (groupe.every((mot, k) => dits[i + k] === mot)) return true;
  }
  return false;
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
