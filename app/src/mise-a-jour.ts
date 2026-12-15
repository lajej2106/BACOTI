// Version installée et mise à jour du jeu (service worker). Ne touche pas au stockage local.
import { registerSW } from 'virtual:pwa-register';

declare const __VERSION__: { date: string; commit: string };

const UNE_HEURE = 60 * 60 * 1000;

let registration: ServiceWorkerRegistration | undefined;
let activer: (() => Promise<void>) | undefined;
let versionPrete = false;
let activerDesQuePrete = false;

/** Active la nouvelle version : le service worker prend la main et la page se recharge. */
function appliquer(): void {
  void activer?.();
}

/** À appeler quand aucune partie n'est en cours (écran titre, accueil) : applique une version déjà téléchargée. */
export function appliquerMiseAJourSiPrete(): void {
  if (versionPrete) appliquer();
}

/** « Version du 14/12/2026 à 21:02 (abc1234) » */
export function libelleVersion(): string {
  const date = new Date(__VERSION__.date);
  const jour = date.toLocaleDateString('fr-FR');
  const heure = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const commit = __VERSION__.commit ? ` (${__VERSION__.commit})` : '';
  return `Version du ${jour} à ${heure}${commit}`;
}

/** Enregistre le service worker : une nouvelle version est téléchargée seule, mais n'est activée (page rechargée) qu'à un moment sûr ou sur demande.
 *  Revérifie à chaque retour au premier plan et toutes les heures. */
export function enregistrerServiceWorker(): void {
  activer = registerSW({
    onNeedRefresh: () => {
      versionPrete = true;
      if (activerDesQuePrete) appliquer();
    },
    onRegisteredSW: (_url, inscrit) => { registration = inscrit; },
  });
  const verifier = () => { if (navigator.onLine) void registration?.update().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
  setInterval(verifier, UNE_HEURE);
}

export type ResultatRecherche = 'nouvelle' | 'a-jour' | 'hors-ligne';

/** Cherche une nouvelle version. Si elle existe, elle est activée tout de suite (la page se recharge) dès qu'elle est téléchargée. */
export async function chercherMiseAJour(): Promise<ResultatRecherche> {
  if (!navigator.onLine || !registration) return 'hors-ligne';
  try {
    await registration.update();
  } catch {
    return 'hors-ligne';
  }
  if (!versionPrete && !registration.installing && !registration.waiting) return 'a-jour';
  activerDesQuePrete = true;
  if (versionPrete) appliquer();
  return 'nouvelle';
}
