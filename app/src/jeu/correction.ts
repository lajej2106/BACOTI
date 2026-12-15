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
      if (ex.clavier === 'calcul') return estAcceptee(enX(reponse as string), ex.reponsesAcceptees.map(enX));
      return estAcceptee(reponse as string, ex.reponsesAcceptees);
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
      return oralJuste(mots(r.transcription), ex.reponsesAcceptees.map(mots), estNombre(ex.reponse));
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

/** Vrai pour « 12 », « -5 », « −5 » (moins typographique), « 3,5 », « 1 000 » (espaces des milliers, fines comprises). */
function estNombre(reponse: string): boolean {
  return /^-?\d+(,\d+)?$/.test(reponse.replaceAll('−', '-').replace(/\s/g, ''));
}

/**
 * Mots qui disent un nombre (français et anglais). « un », « une », « one » n'y sont pas : ce sont aussi des
 * articles ou des pronoms (« c'est un douze »).
 */
const MOTS_NOMBRES = new Set([
  'zero', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize',
  'quatorze', 'quinze', 'seize', 'vingt', 'vingts', 'trente', 'quarante', 'cinquante', 'soixante', 'septante',
  'huitante', 'octante', 'nonante', 'cent', 'cents', 'mille', 'million', 'millions', 'milliard', 'milliards',
  'two', 'three', 'four', 'five', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty',
  'seventy', 'eighty', 'ninety', 'hundred', 'thousand',
]);

/**
 * Une réponse acceptée est dite (mots consécutifs). Pour une réponse numérique, aucun autre nombre (en chiffres
 * ou en lettres) ne doit être dit en plus : « 11 ou 12 » pour 12 est faux, « c'est douze » est juste.
 * Une réponse en mots n'a pas ce contrôle (on ne sait pas quels autres mots seraient « une autre réponse »).
 */
function oralJuste(dits: string[], acceptees: string[][], numerique: boolean): boolean {
  const pris = new Array<boolean>(dits.length).fill(false);
  let trouve = false;
  for (const groupe of [...acceptees].sort((a, b) => b.length - a.length)) {
    if (groupe.length === 0) continue;
    for (let i = 0; i + groupe.length <= dits.length; i++) {
      if (groupe.every((mot, k) => dits[i + k] === mot && !pris[i + k])) {
        groupe.forEach((_, k) => { pris[i + k] = true; });
        trouve = true;
      }
    }
  }
  if (!trouve || !numerique) return trouve;
  return dits.every((mot, i) => pris[i] || !(/^\d+$/.test(mot) || MOTS_NOMBRES.has(mot)));
}

/** Clavier `calcul` : « × » et « * » tapés au clavier de l'appareil valent la touche « x » du jeu. */
function enX(texte: string): string {
  return texte.replace(/[×*]/g, 'x');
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
