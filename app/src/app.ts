// Navigation : un seul écran à l'écran, chargé à la demande depuis app/src/ecrans/<nom>.ts.
// Un écran est une fonction (zone, contexte, params) qui dessine dans la zone et rend sa fonction de nettoyage.
import './app.css';
import { activerVoix, arreter, reglerVoix } from './voix';
import { jourDeJeu } from './jeu/echauffement';
import type { Niveau } from './jeu/banque';
import { poserIcones } from './icones';
import type { creerStockage } from './donnees/stockage';
import type { Profil } from './donnees/modele';
import { appliquerMiseAJourSiPrete } from './mise-a-jour';

export type NomEcran = 'titre' | 'premier-lancement' | 'echauffement' | 'accueil' | 'festival' | 'ambiance'
  | 'morceau' | 'bilan' | 'reglages' | 'loge' | 'battle' | 'voix-bacoti';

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

/** Matières (festivals) : nom affiché et icône (`icones.ts`). */
export const MATIERES: Record<string, { nom: string; icone: string }> = {
  'francais': { nom: 'Français', icone: 'm-francais' },
  'maths': { nom: 'Maths', icone: 'm-maths' },
  'anglais': { nom: 'Anglais', icone: 'm-anglais' },
  'histoire-geo': { nom: 'Histoire-géo', icone: 'm-hg' },
  'sciences': { nom: 'Sciences', icone: 'm-monde' },
  'sciences-techno': { nom: 'Sciences et technologie', icone: 'm-sciences' },
  'svt': { nom: 'SVT', icone: 'm-svt' },
  'physique-chimie': { nom: 'Physique-chimie', icone: 'm-pc' },
  'technologie': { nom: 'Technologie', icone: 'm-techno' },
  'emc': { nom: 'EMC', icone: 'm-emc' },
};

export function matiere(id: string): { nom: string; icone: string } {
  return MATIERES[id] ?? { nom: id, icone: 'm-monde' };
}

/** Phrases de Bacoti (06-personnage-et-univers.md, « Comment Bacoti parle »), selon l'âge. */
export const PHRASES: Record<Age, { accueil: string; bravo: string; erreur: string; monter: string }> = {
  petit: { accueil: 'Coucou {prenom} ! On joue ?', bravo: 'Bravo !', erreur: 'Oups ! On réessaie ?', monter: 'Plus fort ?' },
  moyen: {
    accueil: 'Salut {prenom} ! Le festival t’attend.', bravo: 'Bien joué, ça sonne juste !',
    erreur: 'Fausse note… mais tu y étais presque !', monter: 'Tu montes le son ? Ambiance Bouillant !',
  },
  grand: { accueil: 'Salut {prenom}. La salle est chaude, on y va ?', bravo: 'Propre.', erreur: 'Raté de peu.', monter: 'On passe en Bouillant ?' },
};

export function phrases(niveau: Niveau) {
  return PHRASES[ageDe(niveau)];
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
  reglerVoix(profil?.reglages.voixBacoti);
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
    if (nom === 'titre' || nom === 'accueil') appliquerMiseAJourSiPrete(); // moment sûr : aucune partie en cours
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
