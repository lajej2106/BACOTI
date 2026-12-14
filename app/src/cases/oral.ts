import './oral.css';
import type { Oral, ReponsesParType } from '../jeu/banque';
import { monterClavier } from './clavier';
import { monterMicro } from './lire';

export function afficher(zone: HTMLElement, exercice: Oral, options: { onReponse(reponse: ReponsesParType['oral']): void }): () => void {
  const micro = document.createElement('div');
  micro.className = 'micro';
  const ou = document.createElement('p');
  ou.className = 'oral-ou';
  ou.textContent = 'ou écris ta réponse';
  const clavier = document.createElement('div');
  zone.replaceChildren(micro, ou, clavier);

  const nettoyerMicro = monterMicro(micro, {
    id: exercice.id, libelle: 'Je réponds', langue: exercice.langue ?? 'fr', continu: false, secondesMax: 8,
    aide: 'Écris ta réponse avec le clavier.',
    surTexte: (transcription) => options.onReponse({ transcription }),
  });
  // Un nombre se tape sur le clavier des chiffres, tout le reste sur celui des lettres.
  const type = /^[0-9,-]+$/.test(exercice.reponse) ? 'chiffres' : 'lettres';
  const nettoyerClavier = monterClavier(clavier, type, (saisie) => options.onReponse({ saisie }));

  return () => {
    nettoyerMicro();
    nettoyerClavier();
    zone.replaceChildren();
  };
}
