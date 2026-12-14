// Données de l'enfant gardées dans le navigateur : un profil, et une partie par classe jouée.
// Référence : docs/archi/adr-001-pile.md § 4.2.

import type { Intensite, Niveau } from '../jeu/banque';
import type { ReglagesVoix } from '../voix';

/** Version du format. Toute évolution : version + 1 et une migration dans `stockage.ts`. */
export const VERSION = 1;

export const NIVEAUX: readonly Niveau[] = ['cp', 'ce1', 'ce2', 'cm1', 'cm2', '6e', '5e', '4e', '3e'];

export interface Reglages {
  son: boolean;
  voix: boolean;
  moinsAnimations: boolean;
  /** Clé du service de transcription (Google) : propre à l'appareil, jamais dans le fichier d'export. */
  cleTranscription?: string;
  /** Voix de Bacoti choisie ; absent = préréglage d'origine (complété à la lecture par `completerReglagesVoix`). */
  voixBacoti?: ReglagesVoix;
}

export interface Profil {
  version: number;
  prenom: string;
  classe: Niveau;
  reglages: Reglages;
}

export interface ResultatIntensite {
  meilleureNote: number;
  valide: boolean;
  /** Nombre de parcours joués à cette intensité. */
  parcours: number;
}

/** Tout ce qui touche au jeu est rangé par classe : une classe jamais jouée démarre à 0. */
export interface PartieNiveau {
  version: number;
  cotis: number;
  /** Identifiants des objets achetés (maisons, véhicules, tenues…). */
  achats: string[];
  /** Styles de musique possédés et style porté (identifiants de `bacoti/styles.ts`). */
  bacoti: { styles: string[]; style: string };
  /** Par plateau, puis par intensité. */
  progression: Record<string, Partial<Record<Intensite, ResultatIntensite>>>;
  /** Par plateau : identifiants des cases ratées, à reproposer au parcours suivant. */
  casesARevoir: Record<string, string[]>;
  /** Par identifiant de case : échecs cumulés (au 3e, Bacoti montre l'explication pas à pas). */
  echecs: Record<string, number>;
  /** Jours de jeu au format AAAA-MM-JJ (le jour change à 4 h) ; `derniereIntensite` : où s'est finie la dernière séance. */
  echauffement: { dernierJour: string | null; serie: number; dernierRefait: string | null; derniereIntensite?: Intensite };
}

export const REGLAGES_DEFAUT: Reglages = { son: true, voix: true, moinsAnimations: false };

export function partieNeuve(): PartieNiveau {
  return {
    version: VERSION,
    cotis: 0,
    achats: [],
    bacoti: { styles: ['pop'], style: 'pop' },
    progression: {},
    casesARevoir: {},
    echecs: {},
    echauffement: { dernierJour: null, serie: 0, dernierRefait: null },
  };
}
