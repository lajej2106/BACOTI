import './qcm.css';
import type { Qcm } from '../jeu/banque';
import { toucheLibre } from './clavier';

const FORMES = ['triangle', 'losange', 'rond', 'carre'];

/** Grandes tuiles (forme + couleur + texte) ; partagé avec la case « écouter ». */
export function afficherChoix(zone: HTMLElement, choix: string[], onReponse: (reponse: string) => void): () => void {
  const liste = document.createElement('div');
  liste.className = 'choix';
  liste.setAttribute('role', 'group');
  const tuiles = choix.map((texte, i) => {
    const tuile = document.createElement('button');
    tuile.type = 'button';
    tuile.className = `tuile t${i + 1}`;
    const forme = document.createElement('span');
    forme.className = `forme ${FORMES[i]}`;
    forme.setAttribute('aria-hidden', 'true');
    const libelle = document.createElement('span');
    libelle.className = 'tuile-texte';
    libelle.textContent = texte;
    tuile.append(forme, libelle);
    tuile.addEventListener('click', () => onReponse(texte));
    return tuile;
  });
  liste.append(...tuiles);
  zone.replaceChildren(liste);

  // Touches 1 à 4 ; Entrée ou espace valident la tuile qui a le focus (comportement natif d'un bouton).
  const surTouche = (e: KeyboardEvent) => {
    if (!toucheLibre(zone, e)) return;
    const i = Number(e.key) - 1;
    const reponse = choix[i];
    if (reponse !== undefined) {
      e.preventDefault();
      onReponse(reponse);
    }
  };
  document.addEventListener('keydown', surTouche);
  return () => {
    document.removeEventListener('keydown', surTouche);
    zone.replaceChildren();
  };
}

export function afficher(zone: HTMLElement, exercice: Qcm, options: { onReponse(reponse: string): void }): () => void {
  return afficherChoix(zone, exercice.choix, options.onReponse);
}
