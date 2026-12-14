// E1 : premier lancement. Prénom, classe, puis Bacoti dit bonjour. Écrit le profil dans l'appareil.
import './premier-lancement.css';
import { dessinerBacoti } from '../bacoti/bacoti';
import { appliquerProfil, ecranDuJour, libelleClasse, type Ecran } from '../app';
import { NIVEAUX, REGLAGES_DEFAUT } from '../donnees/modele';
import type { Niveau } from '../jeu/banque';
import { icone } from '../icones';
import { parler } from '../voix';

const QUESTION_PRENOM = 'Comment tu t’appelles ?';
const QUESTION_CLASSE = 'Tu es en quelle classe ?';
const LONGUEUR_PRENOM = 20;

export const ecran: Ecran = (zone, contexte) => {
  let prenom = '';

  function etapes(courante: number): string {
    return [1, 2, 3].map((n) => `<li${n === courante ? ' aria-current="step"' : ''}${n < courante ? ' class="fait"' : ''}><span class="sr">Étape ${n}</span></li>`).join('');
  }

  const hautParleur = (texte: string) => `<button type="button" class="btn btn-sec btn-rond" data-lire="${texte}" aria-label="Écouter">${icone('i-hp')}</button>`;

  function etapePrenom(): void {
    zone.innerHTML = `<section class="ecran ecran-lancement" aria-labelledby="t-lancement"><div class="panneau lancement-boite">
      <ol class="etapes" aria-label="Premier lancement">${etapes(1)}</ol>
      <div class="lancement-ligne">
        <div class="lancement-perso"></div>
        <div class="lancement-champ">
          <div class="lancement-question"><h1 id="t-lancement" class="titre">${QUESTION_PRENOM}</h1>${hautParleur(QUESTION_PRENOM)}</div>
          <label class="sr" for="prenom">Prénom</label>
          <input id="prenom" class="saisie" autocomplete="off" maxlength="${LONGUEUR_PRENOM}" value="">
          <p class="lancement-aide" role="status"></p>
          <button type="button" class="btn" data-suivant>Suivant ${icone('i-suivant')}</button>
        </div>
      </div></div></section>`;
    const champ = zone.querySelector<HTMLInputElement>('#prenom')!;
    champ.value = prenom;
    dessinerBacoti(zone.querySelector<HTMLElement>('.lancement-perso')!, { expression: 'X02' });
    const suivant = () => {
      prenom = champ.value.trim();
      if (!prenom) {
        zone.querySelector('.lancement-aide')!.textContent = 'Écris ton prénom pour continuer.';
        champ.focus();
        return;
      }
      etapeClasse();
    };
    zone.querySelector('[data-suivant]')!.addEventListener('click', suivant);
    champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') suivant(); });
    champ.focus();
  }

  function etapeClasse(): void {
    const tuile = (n: Niveau) => `<button type="button" class="tuile-classe" data-classe="${n}">${libelleClasse(n)}</button>`;
    zone.innerHTML = `<section class="ecran ecran-lancement" aria-labelledby="t-lancement"><div class="panneau lancement-boite">
      <ol class="etapes" aria-label="Premier lancement">${etapes(2)}</ol>
      <div class="lancement-question"><h1 id="t-lancement" class="titre">${QUESTION_CLASSE}</h1>${hautParleur(QUESTION_CLASSE)}</div>
      <div class="classes">${NIVEAUX.slice(0, 5).map(tuile).join('')}</div>
      <div class="classes classes-suite">${NIVEAUX.slice(5).map(tuile).join('')}</div>
    </div></section>`;
    zone.querySelector<HTMLElement>('h1')!.setAttribute('tabindex', '-1');
    zone.querySelector<HTMLElement>('h1')!.focus();
  }

  function etapeSalut(): void {
    const salut = `Salut ${prenom} !`;
    zone.innerHTML = `<section class="ecran ecran-lancement" aria-labelledby="t-lancement"><div class="panneau lancement-boite">
      <ol class="etapes" aria-label="Premier lancement">${etapes(3)}</ol>
      <div class="lancement-salut">
        <div class="lancement-perso grand"></div>
        <div class="lancement-droite">
          <h1 id="t-lancement" class="bulle bulle-xl"></h1>
          <button type="button" class="btn btn-geant" data-continuer>Continuer ${icone('i-suivant')}</button>
        </div>
      </div></div></section>`;
    zone.querySelector('h1')!.textContent = salut;
    dessinerBacoti(zone.querySelector<HTMLElement>('.lancement-perso')!, { expression: 'X01' });
    zone.querySelector('[data-continuer]')!.addEventListener('click', () => contexte.naviguer(ecranDuJour(contexte.stockage)));
    zone.querySelector<HTMLElement>('[data-continuer]')!.focus();
    void parler(salut, 'fr');
  }

  const surClic = (ev: MouseEvent) => {
    const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-classe], [data-lire]');
    if (!cible) return;
    if (cible.dataset.lire) {
      void parler(cible.dataset.lire, 'fr', { obligatoire: true });
      return;
    }
    const classe = cible.dataset.classe as Niveau;
    contexte.stockage.ecrireProfil({ prenom, classe, reglages: { ...REGLAGES_DEFAUT } });
    appliquerProfil(contexte.stockage.lireProfil());
    etapeSalut();
  };
  zone.addEventListener('click', surClic);

  etapePrenom();
  return () => zone.removeEventListener('click', surClic);
};
