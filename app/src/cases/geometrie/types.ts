// Type d'exercice « geometrie » : une figure sur quadrillage et une tâche à faire dessus.
// Coordonnées en carreaux, origine en bas à gauche, y vers le haut (comme un repère).
import type { ExerciceCommun } from '../../jeu/banque';

/** Un point du plan : [x, y] en carreaux. */
export type Coord = [number, number];
export type Trait = [Coord, Coord];
export interface Cercle { centre: Coord; rayon: number }

/** Figure de départ. Segments et angles désignent les points par leur nom. */
export interface FigureGeo {
  largeur: number;                // taille du quadrillage, en carreaux
  hauteur: number;
  quadrillage?: boolean;          // défaut : true
  points: { nom: string; x: number; y: number }[];
  segments?: ([string, string] | [string, string, string])[]; // 3e élément : étiquette affichée (« 6 cm »)
  anglesDroits?: [string, string, string][];                   // codes déjà dessinés ; sommet au milieu
  axe?: Trait;                    // axe de symétrie, tracé en pointillés d'un bord à l'autre
}

/** Élément que l'enfant peut toucher. Un angle s'écrit [côté, sommet, côté]. */
export type ElementGeo = { point: string } | { segment: [string, string] } | { angle: [string, string, string] };

/** Ce que l'enfant doit faire. */
export type TacheGeo =
  | { sorte: 'tracer'; segments?: Trait[]; cercles?: Cercle[] }               // segment, symétrique, cercle
  | { sorte: 'parallele' | 'perpendiculaire'; droite: [string, string]; par: string }
  | { sorte: 'triangle-rectangle'; angleDroitEn?: string }
  | { sorte: 'selectionner'; bonne: ElementGeo }                              // hypoténuse, sommet, angle
  | { sorte: 'angles-droits'; bons: [string, string, string][] };             // poser les marqueurs

export type OutilGeo = 'crayon' | 'regle' | 'equerre' | 'parallele' | 'compas';

export interface Geometrie extends ExerciceCommun {
  type: 'geometrie';
  figure: FigureGeo;
  tache: TacheGeo;
  outils?: OutilGeo[];                               // défaut : tous (tâches de tracé), aucun (sélection)
  tolerance?: { distance?: number; angle?: number }; // carreaux (défaut 0,3) et degrés (défaut 5)
}

/** Ce que la case renvoie. */
export interface ReponseGeometrie {
  segments: Trait[];        // traits de l'enfant, dans l'ordre de tracé
  cercles: Cercle[];
  selection: ElementGeo[];  // éléments touchés ou angles marqués
}
