// Moteur d'un parcours (concert) : tirage des 10 cases, résultat final, suite donnée à une réponse.
// Logique pure, sans DOM : les écrans (ecrans/morceau.ts, ecrans/bilan.ts) s'en servent.

import type { PartieNiveau } from '../donnees/modele';
import type { Exercice, Intensite } from './banque';
import { gainParcours } from './economie';
import { estValide, noteSur20 } from './note';

export const CASES_PAR_PARCOURS = 10;
/** Au 3e échec sur une même case, Bacoti montre l'explication pas à pas. */
export const ECHECS_AVANT_EXPLICATION = 3;
/** Note minimale de chaque disque du bilan. */
export const DISQUES = { bronze: 10, argent: 15, or: 18 };

/**
 * 10 cases parmi les exercices relus de l'intensité (tous s'il y en a moins).
 * Les cases à revoir passent en premier ; le reste est tiré au hasard, en piochant à tour de rôle dans
 * chaque type pour pouvoir alterner. L'ordre final évite deux fois le même type d'affilée quand c'est possible.
 */
export function tirerParcours(
  exercices: Exercice[],
  intensite: Intensite,
  aRevoir: string[],
  hasard: () => number = Math.random,
): Exercice[] {
  const jouables = exercices.filter((ex) => ex.statut === 'relu' && ex.intensite === intensite);
  const ids = new Set(aRevoir);
  const prioritaires = melanger(jouables.filter((ex) => ids.has(ex.id)), hasard).slice(0, CASES_PAR_PARCOURS);
  const autres = melanger(jouables.filter((ex) => !ids.has(ex.id)), hasard);
  return alterner(completerParType(prioritaires, autres));
}

export function resultatParcours(parcours: { bonnes: number; cases: number; intensite: Intensite; dejaValide: boolean }) {
  const note = noteSur20(parcours.bonnes, parcours.cases);
  const valide = estValide(parcours.intensite, note);
  const premiereValidation = valide && !parcours.dejaValide;
  const gain = gainParcours({ intensite: parcours.intensite, valide, premiereValidation, note });
  return { note, valide, gain, premiereValidation };
}

/**
 * Partie après un parcours (sans modifier celle reçue) : meilleure note, validation qui ne se perd jamais,
 * un parcours de plus, gain en Cotis ; cases à revoir : les anciennes restent (sauf celles réussies),
 * les ratées s'ajoutent.
 */
export function appliquerFinParcours(
  partie: PartieNiveau,
  fin: {
    plateauId: string;
    intensite: Intensite;
    resultat: { note: number; valide: boolean; gain: number };
    reussies: string[];
    aRevoir: string[];
  },
): PartieNiveau {
  const { plateauId, intensite, resultat } = fin;
  const avant = partie.progression[plateauId]?.[intensite];
  const ratees = new Set(fin.aRevoir);
  const anciennes = (partie.casesARevoir[plateauId] ?? []).filter((id) => !fin.reussies.includes(id) && !ratees.has(id));
  return {
    ...partie,
    cotis: partie.cotis + resultat.gain,
    progression: {
      ...partie.progression,
      [plateauId]: {
        ...partie.progression[plateauId],
        [intensite]: {
          meilleureNote: Math.max(avant?.meilleureNote ?? 0, resultat.note),
          valide: (avant?.valide ?? false) || resultat.valide,
          parcours: (avant?.parcours ?? 0) + 1,
        },
      },
    },
    casesARevoir: { ...partie.casesARevoir, [plateauId]: [...anciennes, ...ratees] },
  };
}

/** Compteur d'échecs d'une case après une réponse ; remis à 0 par une réussite ou par l'explication. */
export function apresReponse(echecsCase: number, juste: boolean): { echecs: number; montrerExplication: boolean } {
  if (juste) return { echecs: 0, montrerExplication: false };
  const echecs = echecsCase + 1;
  return echecs >= ECHECS_AVANT_EXPLICATION ? { echecs: 0, montrerExplication: true } : { echecs, montrerExplication: false };
}

export function disques(note: number): { bronze: boolean; argent: boolean; or: boolean } {
  return { bronze: note >= DISQUES.bronze, argent: note >= DISQUES.argent, or: note >= DISQUES.or };
}

/** La bonne réponse en clair, pour le Souffleur (vide si elle ne s'écrit pas). */
export function texteBonneReponse(ex: Exercice): string {
  switch (ex.type) {
    case 'qcm':
    case 'ecouter':
    case 'saisie':
    case 'dictee':
    case 'oral':
      return ex.reponse;
    case 'vrai-faux':
      return ex.reponse ? 'Vrai' : 'Faux';
    case 'placer':
      return String(ex.reponse).replace('.', ',');
    case 'ranger':
      return ex.ordre.join(' → ');
    case 'paires':
      return ex.paires.map(([gauche, droite]) => `${gauche} – ${droite}`).join(' · ');
    case 'trier':
      return ex.bacs.map((bac) => `${bac} : ${ex.cartes.filter((c) => c.bac === bac).map((c) => c.texte).join(', ')}`).join(' · ');
    case 'trous': {
      let i = 0;
      return ex.texte.replaceAll('___', () => ex.reponses[i++] ?? '___');
    }
    case 'corriger':
      return ex.fautes.map((f) => `${f.faux} → ${f.correct}`).join(' · ');
    case 'geometrie':
      return ''; // une figure ne se dit pas en texte : pas de Souffleur sur ces cases
    case 'lire':
      return ''; // le texte est déjà sous les yeux de l'enfant : pas de Souffleur
  }
}

function melanger<T>(liste: T[], hasard: () => number): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * Complète jusqu'à 10 cases en piochant chaque fois dans le type le moins représenté parmi les cases déjà prises
 * (la liste `autres` est déjà mélangée : à égalité, le premier type rencontré).
 */
function completerParType(pris: Exercice[], autres: Exercice[]): Exercice[] {
  const choisis = [...pris];
  const reste = [...autres];
  const nombre = (type: string) => choisis.filter((ex) => ex.type === type).length;
  while (choisis.length < CASES_PAR_PARCOURS && reste.length > 0) {
    const suivant = reste.reduce((meilleur, ex) => (nombre(ex.type) < nombre(meilleur.type) ? ex : meilleur));
    choisis.push(suivant);
    reste.splice(reste.indexOf(suivant), 1);
  }
  return choisis;
}

/**
 * Ordonne les cases sans répéter un type quand une autre possibilité existe : à chaque pas, on prend le type
 * (différent du précédent) qui a le plus de cases restantes ; à égalité, la case la plus tôt dans la liste.
 */
function alterner(cases: Exercice[]): Exercice[] {
  const reste = [...cases];
  const ordre: Exercice[] = [];
  while (reste.length > 0) {
    const precedent = ordre.at(-1)?.type;
    const compte = (type: string) => reste.filter((ex) => ex.type === type).length;
    const candidats = reste.some((ex) => ex.type !== precedent) ? reste.filter((ex) => ex.type !== precedent) : reste;
    const choisi = candidats.reduce((meilleur, ex) => (compte(ex.type) > compte(meilleur.type) ? ex : meilleur));
    ordre.push(choisi);
    reste.splice(reste.indexOf(choisi), 1);
  }
  return ordre;
}
