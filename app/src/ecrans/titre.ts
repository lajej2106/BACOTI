// E0 : écran titre. « Jouer » mène au premier lancement, à l'échauffement du jour ou à l'accueil.
import './titre.css';
import { dessinerBacoti } from '../bacoti/bacoti';
import { ecranDuJour, type Ecran } from '../app';
import { icone } from '../icones';

export const ecran: Ecran = (zone, contexte) => {
  zone.innerHTML = `<section class="ecran ecran-titre" aria-labelledby="t-titre">
    <div class="titre-projecteurs" aria-hidden="true"></div>
    <h1 id="t-titre" class="logo titre-logo" aria-label="BACOTI">
      <span class="logo-l" aria-hidden="true">B</span><span class="logo-l" aria-hidden="true">A</span><span class="logo-l" aria-hidden="true">C</span>
      <span class="logo-l logo-o" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#i-disque"/></svg></span>
      <span class="logo-l" aria-hidden="true">T</span><span class="logo-l" aria-hidden="true">I</span>
    </h1>
    <div class="titre-perso"></div>
    <button type="button" class="btn btn-geant">${icone('i-jouer')}Jouer</button>
  </section>`;

  const moinsAnimations = contexte.stockage.lireProfil()?.reglages.moinsAnimations ?? false;
  const perso = zone.querySelector<HTMLElement>('.titre-perso');
  if (perso) dessinerBacoti(perso, { expression: 'X01', moinsAnimations });

  zone.querySelector('button')?.addEventListener('click', () => contexte.naviguer(ecranDuJour(contexte.stockage)));
  return () => {};
};
