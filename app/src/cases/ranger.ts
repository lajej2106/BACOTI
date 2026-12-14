import './ranger.css';
import type { Ranger } from '../jeu/banque';
import { creerValider, garderFocus, melanger, rendreGlissable } from './glisser';

export function afficher(
  zone: HTMLElement,
  exercice: Ranger,
  options: { onReponse(reponse: string[]): void },
): () => void {
  const cartes = melanger(exercice.ordre);
  let choisie: number | null = null; // position de la carte choisie
  let nettoyages: (() => void)[] = [];

  const valider = creerValider(() => {
    valider.disabled = true;
    options.onReponse([...cartes]);
  });

  function echanger(a: number, b: number) {
    [cartes[a], cartes[b]] = [cartes[b] ?? '', cartes[a] ?? ''];
    choisie = null;
    afficherTout();
  }

  function afficherTout() {
    garderFocus(zone, () => {
      nettoyages.forEach((n) => n());
      nettoyages = [];

      const liste = document.createElement('ol');
      liste.className = 'ranger-liste';
      cartes.forEach((texte, i) => {
        const item = document.createElement('li');
        const carte = document.createElement('button');
        carte.type = 'button';
        carte.className = 'carte glissable ranger-carte';
        carte.dataset.cle = String(i);
        carte.dataset.position = String(i);
        carte.setAttribute('aria-pressed', String(choisie === i));
        carte.textContent = texte;
        carte.addEventListener('click', () => {
          if (choisie === null) choisie = i;
          else if (choisie === i) choisie = null;
          else return echanger(choisie, i);
          afficherTout();
        });
        nettoyages.push(rendreGlissable(carte, {
          cibles: '[data-position]',
          surDepot: (cible) => echanger(i, Number(cible.dataset.position)),
        }));
        item.append(carte);
        liste.append(item);
      });

      const aide = document.createElement('p');
      aide.className = 'case-aide';
      aide.textContent = 'Glisse une carte sur une autre pour les échanger, ou touche-les l’une après l’autre.';
      const actions = document.createElement('div');
      actions.className = 'case-actions';
      actions.append(valider);
      zone.replaceChildren(aide, liste, actions);
    });
  }

  afficherTout();
  return () => {
    nettoyages.forEach((n) => n());
    zone.replaceChildren();
  };
}
