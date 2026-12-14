// Remplace {prenom} dans ce que l'enfant lit ou entend d'un exercice. Les réponses attendues ne changent pas.

import type { Exercice } from './banque';

const MARQUE = '{prenom}';

/** {prenom} remplacé dans un texte ; prénom vide : « toi ». */
export function remplacerPrenom(texte: string, prenom: string): string {
  return texte.replaceAll(MARQUE, prenom.trim() || 'toi');
}

/** Copie de l'exercice avec le prénom à la place de {prenom} (consignes, énoncé, indice, explication, choix, textes lus). */
export function personnaliser(exercice: Exercice, prenom: string): Exercice {
  const remplacer = (texte: string) => remplacerPrenom(texte, prenom);
  const copie = {
    ...exercice,
    consigne: remplacer(exercice.consigne),
    indice: remplacer(exercice.indice),
    explication: Array.isArray(exercice.explication) ? exercice.explication.map(remplacer) : remplacer(exercice.explication),
  };
  if (exercice.consigneOrale !== undefined) copie.consigneOrale = remplacer(exercice.consigneOrale);
  if (exercice.enonce !== undefined) copie.enonce = remplacer(exercice.enonce);
  if ('choix' in copie && Array.isArray(copie.choix)) copie.choix = copie.choix.map(remplacer);
  if ('motDicte' in copie) copie.motDicte = remplacer(copie.motDicte);
  if ('texteOral' in copie) copie.texteOral = remplacer(copie.texteOral);
  return copie as Exercice;
}
