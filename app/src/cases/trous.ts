import './trous.css';
import type { Trous } from '../jeu/banque';
import { creerValider, garderFocus, melanger, rendreGlissable } from './glisser';

export function afficher(
  zone: HTMLElement,
  exercice: Trous,
  options: { onReponse(reponse: string[]): void },
): () => void {
  const morceaux = exercice.texte.split('___');
  const ordre = melanger(exercice.etiquettes.map((_, i) => i)); // ordre d'affichage des étiquettes
  const trous: (number | null)[] = morceaux.slice(1).map(() => null); // étiquette posée dans chaque trou
  let choisie: number | null = null;
  let nettoyages: (() => void)[] = [];

  const valider = creerValider(() => {
    valider.disabled = true;
    options.onReponse(trous.map((e) => (e === null ? '' : (exercice.etiquettes[e] ?? ''))));
  });

  function poser(etiquette: number, trou: number) {
    const ancien = trous.indexOf(etiquette);
    if (ancien >= 0) trous[ancien] = null;
    trous[trou] = etiquette; // l'étiquette qui était là retourne dans la réserve
    choisie = null;
    afficherTout();
  }

  function creerEtiquette(i: number): HTMLButtonElement {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'carte glissable';
    bouton.dataset.cle = `e${i}`;
    bouton.textContent = exercice.etiquettes[i] ?? '';
    bouton.setAttribute('aria-pressed', String(choisie === i));
    bouton.addEventListener('click', () => {
      choisie = choisie === i ? null : i;
      afficherTout();
    });
    nettoyages.push(rendreGlissable(bouton, {
      cibles: '[data-trou]',
      surDepot: (cible) => poser(i, Number(cible.dataset.trou)),
    }));
    return bouton;
  }

  function creerTrou(n: number): HTMLButtonElement {
    const trou = document.createElement('button');
    trou.type = 'button';
    trou.className = 'trous-trou';
    trou.dataset.cle = `t${n}`;
    trou.dataset.trou = String(n);
    const pose = trous[n] ?? null;
    const mot = pose === null ? '' : (exercice.etiquettes[pose] ?? '');
    trou.textContent = mot;
    trou.setAttribute('aria-label', pose === null ? `Trou ${n + 1}, vide` : `Trou ${n + 1} : ${mot}`);
    trou.addEventListener('click', () => {
      if (choisie !== null) poser(choisie, n);
      else if (pose !== null) {
        trous[n] = null; // un toucher sur un trou rempli reprend l'étiquette
        afficherTout();
      }
    });
    return trou;
  }

  function afficherTout() {
    garderFocus(zone, () => {
      nettoyages.forEach((net) => net());
      nettoyages = [];

      const phrase = document.createElement('p');
      phrase.className = 'trous-texte';
      morceaux.forEach((morceau, n) => {
        phrase.append(morceau);
        if (n < trous.length) phrase.append(creerTrou(n));
      });

      const reserve = document.createElement('div');
      reserve.className = 'trous-reserve';
      reserve.setAttribute('role', 'group');
      reserve.setAttribute('aria-label', 'Étiquettes');
      reserve.append(...ordre.filter((i) => !trous.includes(i)).map(creerEtiquette));

      const aide = document.createElement('p');
      aide.className = 'case-aide';
      aide.textContent = 'Glisse chaque étiquette dans un trou, ou touche l’étiquette puis le trou. Attention : il y a des intrus.';
      const actions = document.createElement('div');
      actions.className = 'case-actions';
      valider.disabled = trous.includes(null);
      actions.append(valider);
      zone.replaceChildren(aide, phrase, reserve, actions);
    });
  }

  afficherTout();
  return () => {
    nettoyages.forEach((n) => n());
    zone.replaceChildren();
  };
}
