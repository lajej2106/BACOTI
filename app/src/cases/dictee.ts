import './dictee.css';
import type { Dictee } from '../jeu/banque';
import { arreter, parler, voixDisponible } from '../voix';
import { monterChamp } from './clavier';

export function afficher(zone: HTMLElement, exercice: Dictee, options: { onReponse(reponse: string): void }): () => void {
  const ecouter = document.createElement('button');
  ecouter.type = 'button';
  ecouter.className = 'btn-ecouter';
  ecouter.textContent = '🔊 Écouter';
  const etat = document.createElement('p');
  etat.className = 'dictee-etat';
  etat.setAttribute('role', 'status');
  const saisie = document.createElement('div');
  zone.replaceChildren(ecouter, etat, saisie);

  ecouter.addEventListener('click', async () => {
    await parler(exercice.motDicte, 'fr', { obligatoire: true });
    etat.textContent = voixDisponible('fr') ? '' : "Pas de voix sur cet appareil : demande à un adulte de te lire le mot.";
  });
  const nettoyerChamp = monterChamp(saisie, { mode: 'text', pointEnVirgule: false, focus: true }, options.onReponse);

  return () => {
    arreter();
    nettoyerChamp();
    zone.replaceChildren();
  };
}
