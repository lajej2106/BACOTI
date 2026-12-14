import './vrai-faux.css';
import type { VraiFaux } from '../jeu/banque';
import { toucheLibre } from './clavier';

const DISTANCE_BALAYAGE = 60;

export function afficher(zone: HTMLElement, _exercice: VraiFaux, options: { onReponse(reponse: boolean): void }): () => void {
  let repondu = false;
  const repondre = (reponse: boolean) => {
    if (repondu) return;
    repondu = true;
    options.onReponse(reponse);
  };
  const conteneur = document.createElement('div');
  conteneur.className = 'vf';

  const aide = document.createElement('p');
  aide.className = 'vf-aide';
  aide.textContent = '← Faux · Vrai →';

  const boutons = document.createElement('div');
  boutons.className = 'vf-boutons';
  const faux = bouton('Faux', 'vf-faux', 'croix', () => repondre(false));
  const vrai = bouton('Vrai', 'vf-vrai', 'coche', () => repondre(true));
  boutons.append(faux, vrai);

  conteneur.append(aide, boutons);
  zone.replaceChildren(conteneur);

  // Balayage au doigt : à droite = vrai, à gauche = faux.
  let departX: number | null = null;
  conteneur.addEventListener('pointerdown', (e) => { departX = e.clientX; });
  conteneur.addEventListener('pointercancel', () => { departX = null; });
  conteneur.addEventListener('pointerup', (e) => {
    if (departX === null) return;
    const dx = e.clientX - departX;
    departX = null;
    if (dx >= DISTANCE_BALAYAGE) repondre(true);
    else if (dx <= -DISTANCE_BALAYAGE) repondre(false);
  });

  const surTouche = (e: KeyboardEvent) => {
    if (!toucheLibre(zone, e)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); repondre(true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); repondre(false); }
  };
  document.addEventListener('keydown', surTouche);

  return () => {
    document.removeEventListener('keydown', surTouche);
    zone.replaceChildren();
  };
}

function bouton(libelle: string, classe: string, forme: string, action: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `vf-bouton ${classe}`;
  const pictogramme = document.createElement('span');
  pictogramme.className = `vf-forme ${forme}`;
  pictogramme.setAttribute('aria-hidden', 'true');
  const texte = document.createElement('span');
  texte.textContent = libelle;
  b.append(pictogramme, texte);
  b.addEventListener('click', action);
  return b;
}
