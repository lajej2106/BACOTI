import './saisie.css';
import type { Saisie } from '../jeu/banque';
import { modeSaisie, monterChamp } from './clavier';

export function afficher(zone: HTMLElement, exercice: Saisie, options: { onReponse(reponse: string): void }): () => void {
  // `clavier` choisit le clavier de l'appareil : complet pour les lettres et le calcul (signe, /, x, =).
  const mode = exercice.clavier === 'chiffres' ? modeSaisie(exercice.reponsesAcceptees) : 'text';
  return monterChamp(zone, { mode, pointEnVirgule: exercice.clavier !== 'lettres', focus: true }, options.onReponse);
}
