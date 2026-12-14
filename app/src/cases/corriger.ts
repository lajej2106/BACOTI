import './corriger.css';
import type { Corriger } from '../jeu/banque';
import { creerValider, garderFocus, melanger } from './glisser';

export function afficher(
  zone: HTMLElement,
  exercice: Corriger,
  options: { onReponse(reponse: { faux: string; correction: string }[]): void },
): () => void {
  // Mots (lettres, chiffres, trait d'union) et séparateurs (espaces, ponctuation, apostrophes) en alternance.
  const morceaux = exercice.texte.match(/[\p{L}\p{N}-]+|[^\p{L}\p{N}-]+/gu) ?? [];
  const choixMelanges = new Map(exercice.fautes.map((f) => [f.faux, melanger(f.choix)]));
  const corrections = new Map<string, string>(); // mot fautif -> correction choisie
  let ouvert: number | null = null; // position du mot dont les choix sont affichés

  const valider = creerValider(() => {
    valider.disabled = true;
    const fautes = exercice.fautes.filter((f) => corrections.has(f.faux));
    options.onReponse(fautes.map((f) => ({ faux: f.faux, correction: corrections.get(f.faux) ?? '' })));
  });

  const estMot = (morceau: string) => /^[\p{L}\p{N}-]/u.test(morceau);

  function panneau(mot: string): HTMLElement {
    const bloc = document.createElement('div');
    bloc.className = 'corriger-choix';
    bloc.setAttribute('role', 'group');
    bloc.setAttribute('aria-live', 'polite');
    const choix = choixMelanges.get(mot);
    if (choix === undefined) {
      const message = document.createElement('p');
      message.textContent = `« ${mot} » est juste, rien à changer.`;
      bloc.append(message);
    } else {
      const question = document.createElement('p');
      question.textContent = `Comment faut-il écrire « ${mot} » ?`;
      bloc.append(question);
      for (const texte of choix) {
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'carte';
        bouton.dataset.cle = `choix:${texte}`;
        bouton.setAttribute('aria-pressed', String(corrections.get(mot) === texte));
        bouton.textContent = texte;
        bouton.addEventListener('click', () => {
          corrections.set(mot, texte);
          ouvert = null;
          afficherTout();
        });
        bloc.append(bouton);
      }
    }
    const fermer = document.createElement('button');
    fermer.type = 'button';
    fermer.className = 'btn btn-discret';
    fermer.textContent = 'Fermer';
    fermer.addEventListener('click', () => {
      ouvert = null;
      afficherTout();
    });
    bloc.append(fermer);
    return bloc;
  }

  function afficherTout() {
    garderFocus(zone, () => {
      const texte = document.createElement('p');
      texte.className = 'corriger-texte';
      morceaux.forEach((morceau, i) => {
        if (!estMot(morceau)) return void texte.append(morceau);
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'corriger-mot';
        bouton.dataset.cle = `m${i}`;
        const correction = corrections.get(morceau);
        bouton.textContent = correction ?? morceau;
        if (correction !== undefined) bouton.dataset.etat = 'corrige';
        bouton.setAttribute('aria-expanded', String(ouvert === i));
        bouton.addEventListener('click', () => {
          ouvert = ouvert === i ? null : i;
          afficherTout();
        });
        texte.append(bouton);
      });

      const aide = document.createElement('p');
      aide.className = 'case-aide';
      aide.textContent = 'Touche les mots qui te semblent faux, puis choisis la bonne écriture.';
      const actions = document.createElement('div');
      actions.className = 'case-actions';
      valider.disabled = corrections.size === 0;
      actions.append(valider);
      zone.replaceChildren(aide, texte, ...(ouvert === null ? [] : [panneau(morceaux[ouvert] ?? '')]), actions);
    });
  }

  afficherTout();
  return () => zone.replaceChildren();
}
