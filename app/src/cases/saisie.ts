import './saisie.css';
import type { Saisie } from '../jeu/banque';
import { monterClavier } from './clavier';

export function afficher(zone: HTMLElement, exercice: Saisie, options: { onReponse(reponse: string): void }): () => void {
  return monterClavier(zone, exercice.clavier, options.onReponse);
}
