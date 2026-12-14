import './ecouter.css';
import './dictee.css';
import type { Ecouter } from '../jeu/banque';
import { arreter, parler, voixDisponible } from '../voix';
import { afficherChoix } from './qcm';

export function afficher(zone: HTMLElement, exercice: Ecouter, options: { onReponse(reponse: string): void }): () => void {
  const ecouter = document.createElement('button');
  ecouter.type = 'button';
  ecouter.className = 'btn-ecouter';
  ecouter.textContent = '🔊 Écouter';
  const texte = document.createElement('p');
  texte.className = 'ecouter-texte';
  texte.setAttribute('role', 'status');
  const choix = document.createElement('div');
  zone.replaceChildren(ecouter, texte, choix);

  ecouter.addEventListener('click', async () => {
    await parler(exercice.texteOral, exercice.langue, { obligatoire: true });
    // Sans voix sur l'appareil, le texte reste affiché pour que l'exercice reste faisable.
    texte.textContent = voixDisponible(exercice.langue) ? '' : exercice.texteOral;
  });
  const nettoyerChoix = afficherChoix(choix, exercice.choix, options.onReponse);

  return () => {
    arreter();
    nettoyerChoix();
    zone.replaceChildren();
  };
}
