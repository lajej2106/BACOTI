// Lecture, écriture, migration, export et import des données de l'enfant.
// Une clé `bacoti.profil` et une clé `bacoti.niveau.<niveau>` par classe jouée, en JSON, chacune avec sa version.
// Une donnée illisible n'est jamais effacée : elle est mise de côté sous `bacoti.abime.<date>.<clé d'origine>`.

import type { Niveau } from '../jeu/banque';
import { NIVEAUX, REGLAGES_DEFAUT, VERSION, partieNeuve, type PartieNiveau, type Profil } from './modele';

/** Ce que le jeu utilise de `localStorage` (l'appli passe `localStorage`, les tests un faux en mémoire). */
export interface StockageWeb {
  readonly length: number;
  key(index: number): string | null;
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

type Objet = Record<string, unknown>;
export type Migration = (ancienne: Objet) => Objet;
export type ResultatImport = { ok: true } | { ok: false; raison: string };

const PREFIXE = 'bacoti.';
const CLE_PROFIL = 'bacoti.profil';
const PREFIXE_NIVEAU = 'bacoti.niveau.';
const PREFIXE_ABIME = 'bacoti.abime.';

/** Migrations de la version v vers v + 1, rangées sous v. Aucune pour l'instant (version 1). */
export const MIGRATIONS_PROFIL: Record<number, Migration> = {};
export const MIGRATIONS_PARTIE: Record<number, Migration> = {};

function estObjet(x: unknown): x is Objet {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function estNiveau(x: unknown): x is Niveau {
  return NIVEAUX.includes(x as Niveau);
}

function analyser(texte: string): unknown {
  try {
    return JSON.parse(texte);
  } catch {
    return undefined;
  }
}

/** Amène une donnée à la version courante ; `null` si elle n'a pas de version ou si aucune migration n'y mène. */
export function migrer(donnee: unknown, migrations: Record<number, Migration>): Objet | null {
  if (!estObjet(donnee)) return null;
  let version = donnee.version;
  if (typeof version !== 'number') return null;
  let courante = donnee;
  while (version < VERSION) {
    const etape = migrations[version];
    if (!etape) return null;
    version += 1;
    courante = { ...etape(courante), version };
  }
  return version === VERSION ? courante : null;
}

const GENRES = {
  profil: {
    migrations: MIGRATIONS_PROFIL,
    estLisible: (o: Objet) => typeof o.prenom === 'string' && estNiveau(o.classe),
  },
  partie: {
    migrations: MIGRATIONS_PARTIE,
    estLisible: (o: Objet) => typeof o.cotis === 'number' && Number.isFinite(o.cotis),
  },
};

function genreDe(cle: string) {
  if (cle === CLE_PROFIL) return GENRES.profil;
  if (cle.startsWith(PREFIXE_NIVEAU) && estNiveau(cle.slice(PREFIXE_NIVEAU.length))) return GENRES.partie;
  return undefined;
}

/** Donnée d'une clé de profil ou de partie, migrée ; `null` si elle est illisible. */
function interpreter(cle: string, donnee: unknown): Objet | null {
  const genre = genreDe(cle);
  if (!genre) return null;
  const migree = migrer(donnee, genre.migrations);
  return migree && genre.estLisible(migree) ? migree : null;
}

function clesBacoti(storage: StockageWeb): string[] {
  const cles: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const cle = storage.key(i);
    if (cle?.startsWith(PREFIXE)) cles.push(cle);
  }
  return cles;
}

/**
 * Lit une clé de profil ou de partie. Absente : `null`. Illisible : son texte est copié sous une clé
 * `bacoti.abime.*` avant d'être retiré, puis `null` (si la copie échoue, l'erreur remonte et rien n'est retiré).
 */
function lire(storage: StockageWeb, cle: string, maintenant: () => Date): Objet | null {
  const texte = storage.getItem(cle);
  if (texte === null) return null;
  const donnee = interpreter(cle, analyser(texte));
  if (donnee === null) {
    storage.setItem(`${PREFIXE_ABIME}${maintenant().toISOString()}.${cle.slice(PREFIXE.length)}`, texte);
    storage.removeItem(cle);
  }
  return donnee;
}

export function creerStockage(storage: StockageWeb, maintenant: () => Date = () => new Date()) {
  const cleNiveau = (niveau: Niveau) => PREFIXE_NIVEAU + niveau;

  return {
    /** `null` au premier lancement (ou si le profil était illisible : voir `listerAbimes`). */
    lireProfil(): Profil | null {
      const lu = lire(storage, CLE_PROFIL, maintenant);
      if (!lu) return null;
      const reglages = estObjet(lu.reglages) ? lu.reglages : {};
      return { ...lu, reglages: { ...REGLAGES_DEFAUT, ...reglages } } as Profil;
    },

    ecrireProfil(profil: Omit<Profil, 'version'>): void {
      lire(storage, CLE_PROFIL, maintenant); // met de côté une donnée illisible avant de l'écraser
      storage.setItem(CLE_PROFIL, JSON.stringify({ ...profil, version: VERSION }));
    },

    /** Une classe jamais jouée démarre à 0. */
    lirePartie(niveau: Niveau): PartieNiveau {
      const lue = lire(storage, cleNiveau(niveau), maintenant);
      return { ...partieNeuve(), ...lue } as PartieNiveau;
    },

    ecrirePartie(niveau: Niveau, partie: Omit<PartieNiveau, 'version'>): void {
      lire(storage, cleNiveau(niveau), maintenant);
      storage.setItem(cleNiveau(niveau), JSON.stringify({ ...partie, version: VERSION }));
    },

    /** Clés des données mises de côté parce qu'illisibles : à signaler à l'enfant (elles partent dans l'export). */
    listerAbimes(): string[] {
      return clesBacoti(storage).filter((cle) => cle.startsWith(PREFIXE_ABIME));
    },
  };
}

/**
 * Toutes les clés `bacoti.*` dans un texte JSON : profil et parties en objets, le reste (données mises
 * de côté) en texte tel quel. Une donnée illisible est d'abord mise de côté, comme à la lecture.
 */
export function exporter(storage: StockageWeb, maintenant: Date = new Date()): string {
  const horloge = () => maintenant;
  for (const cle of clesBacoti(storage)) if (genreDe(cle)) lire(storage, cle, horloge);

  const donnees: Objet = {};
  for (const cle of clesBacoti(storage)) {
    donnees[cle] = genreDe(cle) ? lire(storage, cle, horloge) : storage.getItem(cle);
  }
  // La clé du service de transcription reste sur l'appareil : le fichier peut circuler.
  const profil = donnees[CLE_PROFIL];
  const cleActuelle = estObjet(profil) && estObjet(profil.reglages) ? profil.reglages.cleTranscription : undefined;
  if (estObjet(profil)) donnees[CLE_PROFIL] = sansCleTranscription(profil);
  for (const cle of Object.keys(donnees)) {
    const texte = donnees[cle];
    if (cle.startsWith(PREFIXE_ABIME) && typeof texte === 'string') {
      donnees[cle] = copieSansCleTranscription(texte, typeof cleActuelle === 'string' ? cleActuelle : '');
    }
  }
  return JSON.stringify({ application: 'bacoti', version: VERSION, date: maintenant.toISOString(), donnees }, null, 2);
}

function sansCleTranscription(profil: Objet): Objet {
  if (!estObjet(profil.reglages) || !('cleTranscription' in profil.reglages)) return profil;
  const { cleTranscription: _, ...reglages } = profil.reglages;
  return { ...profil, reglages };
}

/**
 * Copie mise de côté, débarrassée de toute clé de transcription : objet lisible nettoyé champ par champ ;
 * sinon, toute paire `"cleTranscription": "…"` retirée du texte, ainsi que la clé actuelle de l'appareil.
 */
function copieSansCleTranscription(texte: string, cleActuelle: string): string {
  const donnee = analyser(texte);
  let propre = estObjet(donnee) ? JSON.stringify(sansCleTranscription(donnee)) : texte;
  if (propre === JSON.stringify(donnee)) propre = texte; // rien retiré : texte gardé tel quel
  propre = propre.replace(/"cleTranscription"\s*:\s*"(?:[^"\\]|\\.)*"?\s*,?/g, '');
  return cleActuelle.length >= 8 ? propre.replaceAll(cleActuelle, '') : propre;
}

/**
 * Contrôle tout le fichier avant d'écrire quoi que ce soit ; en cas de refus, rien n'est effacé.
 * Accepté : profil et parties remplacés entièrement (les données mises de côté sur l'appareil restent ;
 * une copie abîmée du fichier qui porte le nom d'une copie de l'appareil est renommée `<clé>.2`, `.3`…).
 */
export function importer(storage: StockageWeb, texte: string): ResultatImport {
  const refus = (raison: string): ResultatImport => ({ ok: false, raison });

  const fichier = analyser(texte);
  if (!estObjet(fichier) || fichier.application !== 'bacoti' || !estObjet(fichier.donnees)) {
    return refus('Ce fichier n’est pas une sauvegarde BACOTI.');
  }
  const version = fichier.version;
  if (typeof version !== 'number') return refus('Ce fichier n’indique pas sa version.');
  if (version > VERSION) return refus('Ce fichier vient d’une version plus récente de BACOTI.');
  if (!Number.isInteger(version) || version < 1) return refus('Ce fichier a une version inconnue.');

  const aEcrire: [string, string][] = [];
  for (const [cle, valeur] of Object.entries(fichier.donnees)) {
    if (genreDe(cle)) {
      const donnee = interpreter(cle, valeur);
      if (!donnee) return refus('Ce fichier contient des données abîmées ou d’une version inconnue.');
      aEcrire.push([cle, JSON.stringify(cle === CLE_PROFIL ? garderCleTranscription(storage, donnee) : donnee)]);
    } else if (cle.startsWith(PREFIXE) && typeof valeur === 'string') {
      aEcrire.push([cle, valeur]);
    } else {
      return refus('Ce fichier contient des données inconnues.');
    }
  }
  if (!aEcrire.some(([cle]) => cle === CLE_PROFIL)) return refus('Ce fichier ne contient pas de profil.');

  // Une copie abîmée déjà sur l'appareil n'est jamais écrasée : celle du fichier prend un autre nom.
  const libre = (cle: string) => {
    let nom = cle;
    for (let n = 2; storage.getItem(nom) !== null; n++) nom = `${cle}.${n}`;
    return nom;
  };
  const ecritures = aEcrire.flatMap(([cle, valeur]): [string, string][] => {
    if (!cle.startsWith(PREFIXE_ABIME)) return [[cle, valeur]];
    return storage.getItem(cle) === valeur ? [] : [[libre(cle), valeur]];
  });

  // Profil en premier : c'est lui qu'on remet d'abord si la restauration manque de place.
  const aRemplacer = clesBacoti(storage)
    .filter((cle) => !cle.startsWith(PREFIXE_ABIME))
    .sort((a, b) => Number(b === CLE_PROFIL) - Number(a === CLE_PROFIL));
  const avant = aRemplacer.map((cle): [string, string | null] => [cle, storage.getItem(cle)]);
  const ecrites: string[] = [];
  try {
    for (const cle of aRemplacer) storage.removeItem(cle);
    for (const [cle, valeur] of ecritures) {
      ecrites.push(cle);
      storage.setItem(cle, valeur);
    }
  } catch {
    // Plus de place : on retire tout ce que l'import a écrit, puis on remet l'appareil comme avant.
    for (const cle of ecrites) storage.removeItem(cle);
    for (const [cle, valeur] of avant) if (valeur !== null) storage.setItem(cle, valeur);
    return refus('Il n’y a pas assez de place sur l’appareil pour importer ce fichier.');
  }
  return { ok: true };
}

/** La clé du service de transcription n'est pas dans les fichiers d'export : celle de l'appareil est gardée. */
function garderCleTranscription(storage: StockageWeb, profil: Objet): Objet {
  const actuel = analyser(storage.getItem(CLE_PROFIL) ?? '');
  const cle = estObjet(actuel) && estObjet(actuel.reglages) ? actuel.reglages.cleTranscription : undefined;
  if (typeof cle !== 'string' || !cle) return profil;
  return { ...profil, reglages: { ...(estObjet(profil.reglages) ? profil.reglages : {}), cleTranscription: cle } };
}

/** `bacoti-<prénom>-<AAAA-MM-JJ>.json`, date locale ; le prénom est réduit aux lettres, chiffres et tirets. */
export function nomFichierExport(prenom: string, date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  const jour = `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
  const nom = prenom.replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '');
  return nom ? `bacoti-${nom}-${jour}.json` : `bacoti-${jour}.json`;
}

/** Demande au navigateur de ne pas effacer les données ; `false` s'il refuse ou ne sait pas le faire. */
export async function demanderPersistance(): Promise<boolean> {
  try {
    return (await globalThis.navigator?.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
