// Navigation : un seul écran à l'écran, chargé à la demande depuis app/src/ecrans/<nom>.ts.
// Un écran est une fonction (zone, contexte, params) qui dessine dans la zone et rend sa fonction de nettoyage.
import './app.css';
import { activerVoix, arreter } from './voix';
import { jourDeJeu } from './jeu/echauffement';
import type { Niveau } from './jeu/banque';
import { poserIcones } from './icones';
import type { creerStockage } from './donnees/stockage';
import type { Profil } from './donnees/modele';

export type NomEcran = 'titre' | 'premier-lancement' | 'echauffement' | 'accueil' | 'festival' | 'ambiance'
  | 'morceau' | 'bilan' | 'reglages' | 'loge' | 'battle';

export interface Contexte {
  stockage: ReturnType<typeof creerStockage>;
  naviguer(ecran: NomEcran, params?: Record<string, unknown>): void;
}

export type Ecran = (zone: HTMLElement, contexte: Contexte, params: Record<string, unknown>) => () => void;

/** Registre des écrans : tous les fichiers de `ecrans/`, chargés à la demande. Un écran absent affiche « Bientôt ». */
const MODULES = import.meta.glob<{ ecran?: Ecran }>('./ecrans/*.ts');

export type Age = 'petit' | 'moyen' | 'grand';

const LIBELLES: Record<Niveau, string> = {
  cp: 'CP', ce1: 'CE1', ce2: 'CE2', cm1: 'CM1', cm2: 'CM2', '6e': '6e', '5e': '5e', '4e': '4e', '3e': '3e',
};

export function libelleClasse(niveau: Niveau): string {
  return LIBELLES[niveau];
}

/** Cycle 2 (CP à CE2) : petit ; cycle 3 (CM1 à 6e) : moyen ; cycle 4 : grand. */
export function ageDe(niveau: Niveau): Age {
  if (niveau === 'cp' || niveau === 'ce1' || niveau === 'ce2') return 'petit';
  if (niveau === 'cm1' || niveau === 'cm2' || niveau === '6e') return 'moyen';
  return 'grand';
}

/** Pose sur la page ce qui dépend du profil : âge (tailles), moins d'animations, voix. */
export function appliquerProfil(profil: Profil | null): void {
  const racine = document.documentElement;
  if (profil) racine.dataset.age = ageDe(profil.classe);
  else delete racine.dataset.age;
  racine.classList.toggle('moins-anim', profil?.reglages.moinsAnimations ?? false);
  activerVoix(profil?.reglages.voix ?? true);
}

/** Premier écran après le titre : échauffement tant qu'il n'est pas fait aujourd'hui, sinon accueil. */
export function ecranDuJour(stockage: Contexte['stockage']): NomEcran {
  const profil = stockage.lireProfil();
  if (!profil) return 'premier-lancement';
  const fait = stockage.lirePartie(profil.classe).echauffement.dernierJour;
  return fait === jourDeJeu(new Date()) ? 'accueil' : 'echauffement';
}

const bientot: Ecran = (zone, contexte) => {
  zone.innerHTML = `<section class="ecran ecran-bientot" aria-labelledby="t-bientot">
    <div class="panneau">
      <h1 id="t-bientot" class="titre">Bientôt</h1>
      <p>Cet écran arrive bientôt.</p>
      <button type="button" class="btn">Retour à l’accueil</button>
    </div>
  </section>`;
  zone.querySelector('button')?.addEventListener('click', () => contexte.naviguer('accueil'));
  return () => {};
};

export function demarrer(zone: HTMLElement, stockage: Contexte['stockage']): void {
  poserIcones();
  let nettoyer: () => void = () => {};
  let numero = 0;

  async function afficher(nom: NomEcran, params: Record<string, unknown>): Promise<void> {
    const mien = ++numero;
    nettoyer();
    nettoyer = () => {};
    arreter();
    const charge = MODULES[`./ecrans/${nom}.ts`];
    const ecran = charge ? (await charge()).ecran : undefined;
    if (mien !== numero) return; // une autre navigation a pris le relais pendant le chargement
    appliquerProfil(stockage.lireProfil());
    zone.replaceChildren();
    nettoyer = (ecran ?? bientot)(zone, contexte, params);
    window.scrollTo(0, 0);
    if (!zone.contains(document.activeElement)) {
      const titre = zone.querySelector<HTMLElement>('h1');
      titre?.setAttribute('tabindex', '-1');
      titre?.focus();
    }
  }

  const contexte: Contexte = {
    stockage,
    naviguer: (ecran, params = {}) => void afficher(ecran, params),
  };

  appliquerProfil(stockage.lireProfil());
  contexte.naviguer('titre');
}
