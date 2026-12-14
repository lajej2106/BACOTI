import './paires.css';
import type { Paires } from '../jeu/banque';
import { creerValider, garderFocus, melanger } from './glisser';

type Cote = 'gauche' | 'droite';

export function afficher(
  zone: HTMLElement,
  exercice: Paires,
  options: { onReponse(reponse: [string, string][]): void },
): () => void {
  const gauche = melanger(exercice.paires.map((p) => p[0]));
  const droite = melanger(exercice.paires.map((p) => p[1]));
  const liens: [string, string][] = []; // paires reliées, dans l'ordre où on les a faites
  let attente: { cote: Cote; texte: string } | null = null;

  const valider = creerValider(() => {
    valider.disabled = true;
    options.onReponse(gauche.flatMap((g) => liens.filter((l) => l[0] === g)));
  });

  const numero = (cote: Cote, texte: string) =>
    liens.findIndex((l) => l[cote === 'gauche' ? 0 : 1] === texte) + 1;

  function toucher(cote: Cote, texte: string) {
    const rang = numero(cote, texte);
    if (rang > 0) {
      liens.splice(rang - 1, 1); // toucher un mot relié le détache
      attente = null;
    } else if (attente === null || attente.cote === cote) {
      attente = attente?.texte === texte ? null : { cote, texte };
    } else {
      liens.push(cote === 'gauche' ? [texte, attente.texte] : [attente.texte, texte]);
      attente = null;
    }
    afficherTout();
  }

  function colonne(cote: Cote, textes: string[]): HTMLElement {
    const liste = document.createElement('ul');
    liste.className = 'paires-colonne';
    for (const texte of textes) {
      const item = document.createElement('li');
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'carte paires-carte';
      bouton.dataset.cle = `${cote}:${texte}`;
      const rang = numero(cote, texte);
      if (rang > 0) bouton.dataset.lien = String(((rang - 1) % 4) + 1);
      bouton.setAttribute('aria-pressed', String(attente?.cote === cote && attente.texte === texte));
      const libelle = document.createElement('span');
      libelle.textContent = texte;
      bouton.append(libelle);
      if (rang > 0) {
        const pastille = document.createElement('span');
        pastille.className = 'paires-numero';
        pastille.textContent = String(rang);
        pastille.setAttribute('aria-label', `relié, paire ${rang}`);
        bouton.append(pastille);
      }
      bouton.addEventListener('click', () => toucher(cote, texte));
      item.append(bouton);
      liste.append(item);
    }
    return liste;
  }

  function afficherTout() {
    garderFocus(zone, () => {
      const aide = document.createElement('p');
      aide.className = 'case-aide';
      aide.textContent = 'Touche un mot, puis celui qui va avec. Touche un mot relié pour le détacher.';
      const colonnes = document.createElement('div');
      colonnes.className = 'paires-colonnes';
      colonnes.append(colonne('gauche', gauche), colonne('droite', droite));
      const actions = document.createElement('div');
      actions.className = 'case-actions';
      valider.disabled = liens.length < gauche.length;
      actions.append(valider);
      zone.replaceChildren(aide, colonnes, actions);
    });
  }

  afficherTout();
  return () => zone.replaceChildren();
}
