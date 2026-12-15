import './oral.css';
import type { Oral, ReponsesParType } from '../jeu/banque';
import { modeSaisie, monterChamp } from './clavier';
import { monterMicro } from './lire';

export function afficher(zone: HTMLElement, exercice: Oral, options: { onReponse(reponse: ReponsesParType['oral']): void }): () => void {
  const micro = document.createElement('div');
  micro.className = 'micro';
  const ou = document.createElement('p');
  ou.className = 'oral-ou';
  ou.textContent = 'ou écris ta réponse';
  const saisie = document.createElement('div');
  zone.replaceChildren(micro, ou, saisie);

  const nettoyerMicro = monterMicro(micro, {
    id: exercice.id, libelle: 'Je réponds', langue: exercice.langue ?? 'fr', continu: false, secondesMax: 8,
    aide: 'Écris ta réponse avec le clavier.',
    surTexte: (transcription) => options.onReponse({ transcription }),
  });
  // Un nombre se tape sur le clavier des chiffres, tout le reste sur le clavier complet. Pas de focus automatique :
  // le clavier de l'appareil cacherait le micro, qui est la façon principale de répondre.
  const mode = modeSaisie([exercice.reponse]);
  const nettoyerChamp = monterChamp(saisie, { mode, pointEnVirgule: mode !== 'text', focus: false }, (texte) => options.onReponse({ saisie: texte }));

  return () => {
    nettoyerMicro();
    nettoyerChamp();
    zone.replaceChildren();
  };
}
