// Format des banques d'exercices (contenu/banques/). Référence : docs/archi/format-banques.md.
import type { Geometrie, ReponseGeometrie } from '../cases/geometrie/types';

export type Niveau = 'cp' | 'ce1' | 'ce2' | 'cm1' | 'cm2' | '6e' | '5e' | '4e' | '3e';
export type Intensite = 'normal' | 'bouillant' | 'feu';

export interface ExerciceCommun {
  id: string; intensite: Intensite; attendu: string; source: string;
  notionSuperieure?: string | null; consigne: string; consigneOrale?: string; enonce?: string;
  indice: string; explication: string | string[]; verification: string;
  chronoSecondes?: number; statut: 'brouillon' | 'relu';
}
export interface Qcm extends ExerciceCommun { type: 'qcm'; choix: string[]; reponse: string }
export interface VraiFaux extends ExerciceCommun { type: 'vrai-faux'; reponse: boolean }
export interface Trier extends ExerciceCommun { type: 'trier'; bacs: string[]; cartes: { texte: string; bac: string }[] }
export interface Ranger extends ExerciceCommun { type: 'ranger'; ordre: string[] }
export interface Paires extends ExerciceCommun { type: 'paires'; paires: [string, string][] }
export interface Saisie extends ExerciceCommun { type: 'saisie'; reponse: string; reponsesAcceptees: string[]; clavier: 'chiffres' | 'calcul' | 'lettres' }
export interface Dictee extends ExerciceCommun { type: 'dictee'; motDicte: string; reponse: string; reponsesAcceptees: string[] }
export interface Ecouter extends ExerciceCommun { type: 'ecouter'; texteOral: string; langue: 'fr' | 'en'; choix: string[]; reponse: string }
export interface Placer extends ExerciceCommun { type: 'placer'; droite: { min: number; max: number; pas: number }; reponse: number; tolerance?: number }
export interface Trous extends ExerciceCommun { type: 'trous'; texte: string; etiquettes: string[]; reponses: string[] }
export interface Corriger extends ExerciceCommun { type: 'corriger'; texte: string; fautes: { faux: string; correct: string; choix: string[] }[] }
/** Lire à voix haute ; `langue` absente : français. */
export interface Lire extends ExerciceCommun { type: 'lire'; texteALire: string; seuil?: number; langue?: 'fr' | 'en' }
/** Répondre à l'oral ; `langue` absente : français. */
export interface Oral extends ExerciceCommun { type: 'oral'; reponse: string; reponsesAcceptees: string[]; langue?: 'fr' | 'en' }
export type Exercice = Qcm | VraiFaux | Trier | Ranger | Paires | Saisie | Dictee | Ecouter | Placer | Trous | Corriger | Geometrie | Lire | Oral;

export interface Plateau { id: string; titre: string; niveau: Niveau; matiere: string; attendus: string[] }
export interface Banque { plateau: Plateau; exercices: Exercice[] }

/** Ce que chaque case renvoie, par type. */
export interface ReponsesParType {
  'qcm': string; 'ecouter': string; 'vrai-faux': boolean;
  'trier': Record<string, string>;          // texte de la carte -> bac choisi (textes de cartes uniques)
  'ranger': string[]; 'paires': [string, string][];
  'saisie': string; 'dictee': string; 'placer': number;
  'trous': string[];                         // une étiquette par trou, dans l'ordre
  'corriger': { faux: string; correction: string }[]; // mots touchés et correction choisie
  'geometrie': ReponseGeometrie;
  'lire': { transcription: string } | { declare: true };   // declare : « Je l'ai lu », sans micro
  'oral': { transcription: string } | { saisie: string };   // saisie : réponse tapée au clavier du jeu
}
