import './trier.css';
import type { Trier } from '../jeu/banque';
import { creerValider, garderFocus, melanger, rendreGlissable } from './glisser';

export function afficher(
  zone: HTMLElement,
  exercice: Trier,
  options: { onReponse(reponse: Record<string, string>): void },
): () => void {
  const ordre = melanger(exercice.cartes.map((c) => c.texte));
  const rangement = new Map<string, string>(); // texte de la carte -> bac
  let choisie: string | null = null;
  let nettoyages: (() => void)[] = [];

  const valider = creerValider(() => {
    valider.disabled = true;
    options.onReponse(Object.fromEntries(rangement));
  });

  function poser(texte: string, bac: string) {
    rangement.set(texte, bac);
    choisie = null;
    afficherTout();
  }

  function creerCarte(texte: string): HTMLButtonElement {
    const carte = document.createElement('button');
    carte.type = 'button';
    carte.className = 'carte glissable';
    carte.dataset.cle = texte;
    carte.textContent = texte;
    carte.setAttribute('aria-pressed', String(choisie === texte));
    carte.addEventListener('click', () => {
      if (rangement.has(texte)) rangement.delete(texte); // une carte rangée se reprend d'un toucher
      choisie = choisie === texte || rangement.has(texte) ? null : texte;
      afficherTout();
    });
    nettoyages.push(rendreGlissable(carte, {
      cibles: '[data-bac]',
      surDepot: (cible) => poser(texte, cible.dataset.bac ?? ''),
    }));
    return carte;
  }

  function afficherTout() {
    garderFocus(zone, () => {
      nettoyages.forEach((n) => n());
      nettoyages = [];

      const pioche = document.createElement('div');
      pioche.className = 'trier-pioche';
      pioche.setAttribute('role', 'group');
      pioche.setAttribute('aria-label', 'Cartes à ranger');
      pioche.append(...ordre.filter((t) => !rangement.has(t)).map(creerCarte));

      const bacs = document.createElement('div');
      bacs.className = 'trier-bacs';
      for (const nom of exercice.bacs) {
        const bac = document.createElement('div');
        bac.className = 'trier-bac';
        bac.dataset.bac = nom;
        const titre = document.createElement('button');
        titre.type = 'button';
        titre.className = 'trier-bac-nom';
        titre.dataset.cle = `bac:${nom}`;
        titre.textContent = nom;
        titre.disabled = choisie === null;
        titre.addEventListener('click', () => choisie !== null && poser(choisie, nom));
        const contenu = document.createElement('div');
        contenu.className = 'trier-bac-cartes';
        contenu.append(...ordre.filter((t) => rangement.get(t) === nom).map(creerCarte));
        bac.append(titre, contenu);
        bacs.append(bac);
      }

      const aide = document.createElement('p');
      aide.className = 'case-aide';
      aide.textContent = 'Glisse chaque carte dans son bac, ou touche la carte puis le bac.';
      const actions = document.createElement('div');
      actions.className = 'case-actions';
      valider.disabled = rangement.size < ordre.length;
      actions.append(valider);
      zone.replaceChildren(aide, pioche, bacs, actions);
    });
  }

  afficherTout();
  return () => {
    nettoyages.forEach((n) => n());
    zone.replaceChildren();
  };
}
