// Correction d'un exercice de géométrie, par tolérance. Pur : sans DOM.
import type { Cercle, Coord, ElementGeo, FigureGeo, Geometrie, ReponseGeometrie, Trait } from './types';

export const TOLERANCE_DISTANCE = 0.3; // carreaux
export const TOLERANCE_ANGLE = 5;      // degrés

export function distance(a: Coord, b: Coord): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function longueur(t: Trait): number {
  return distance(t[0], t[1]);
}

export function distancePointTrait(p: Coord, [a, b]: Trait): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const carre = dx * dx + dy * dy;
  const k = carre === 0 ? 0 : Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / carre));
  return distance(p, [a[0] + k * dx, a[1] + k * dy]);
}

/** Angle entre les droites portant deux traits, de 0 à 90 degrés. */
export function angleEntreDroites(s: Trait, t: Trait): number {
  const direction = ([a, b]: Trait) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const ecart = Math.abs(direction(s) - direction(t)) * 180 / Math.PI % 180;
  return ecart > 90 ? 180 - ecart : ecart;
}

/** Angle de sommet `v` entre les demi-droites [v u) et [v w), de 0 à 180 degrés. */
export function angleAuSommet(u: Coord, v: Coord, w: Coord): number {
  const a = Math.atan2(u[1] - v[1], u[0] - v[0]);
  const b = Math.atan2(w[1] - v[1], w[0] - v[0]);
  const ecart = Math.abs(a - b) * 180 / Math.PI;
  return ecart > 180 ? 360 - ecart : ecart;
}

export function pointNomme(figure: FigureGeo, nom: string): Coord | undefined {
  const p = figure.points.find((point) => point.nom === nom);
  return p ? [p.x, p.y] : undefined;
}

export function traitsDeLaFigure(figure: FigureGeo): Trait[] {
  return (figure.segments ?? []).flatMap(([de, a]) => {
    const p = pointNomme(figure, de);
    const q = pointNomme(figure, a);
    return p && q ? [[p, q] as Trait] : [];
  });
}

/** Angles formés par deux segments de la figure qui partagent une extrémité (ni nuls ni plats). */
export function anglesDeLaFigure(figure: FigureGeo): [string, string, string][] {
  const segments = figure.segments ?? [];
  const angles: [string, string, string][] = [];
  segments.forEach(([a, b], i) => {
    for (const [c, d] of segments.slice(i + 1)) {
      const sommet = a === c || a === d ? a : b === c || b === d ? b : undefined;
      if (sommet === undefined) continue;
      const u = sommet === a ? b : a;
      const w = sommet === c ? d : c;
      const pu = pointNomme(figure, u);
      const pv = pointNomme(figure, sommet);
      const pw = pointNomme(figure, w);
      if (!pu || !pv || !pw || u === w) continue;
      const mesure = angleAuSommet(pu, pv, pw);
      if (mesure > 1 && mesure < 179) angles.push([u, sommet, w]);
    }
  });
  return angles;
}

function memeTrait(s: Trait, t: Trait, tolerance: number): boolean {
  return (distance(s[0], t[0]) <= tolerance && distance(s[1], t[1]) <= tolerance)
    || (distance(s[0], t[1]) <= tolerance && distance(s[1], t[0]) <= tolerance);
}

function memeCercle(c: Cercle, d: Cercle, tolerance: number): boolean {
  return distance(c.centre, d.centre) <= tolerance && Math.abs(c.rayon - d.rayon) <= tolerance;
}

export function memeElement(a: ElementGeo, b: ElementGeo): boolean {
  if ('point' in a && 'point' in b) return a.point === b.point;
  if ('segment' in a && 'segment' in b) {
    const [p, q] = a.segment;
    const [r, s] = b.segment;
    return (p === r && q === s) || (p === s && q === r);
  }
  if ('angle' in a && 'angle' in b) {
    const [p, v, q] = a.angle;
    const [r, w, s] = b.angle;
    return v === w && ((p === r && q === s) || (p === s && q === r));
  }
  return false;
}

/** Chaque attendu est donné et chaque donné est attendu. */
function memesEnsembles<T>(donnes: T[], attendus: T[], egal: (x: T, y: T) => boolean): boolean {
  return attendus.every((a) => donnes.some((d) => egal(d, a)))
    && donnes.every((d) => attendus.some((a) => egal(d, a)));
}

/** Les traits de l'enfant, sans les traits nuls ni ceux qui repassent sur un segment de la figure. */
function traitsNouveaux(exercice: Geometrie, reponse: ReponseGeometrie, tolerance: number): Trait[] {
  const figure = traitsDeLaFigure(exercice.figure);
  return reponse.segments.filter((t) => longueur(t) > tolerance && !figure.some((f) => memeTrait(t, f, tolerance)));
}

/** Les trois sommets si les trois traits ferment un triangle, sinon null. */
function sommetsDuTriangle(s1: Trait, s2: Trait, s3: Trait, tolerance: number): [Coord, Coord, Coord] | null {
  const sens = ([a, b]: Trait): Trait[] => [[a, b], [b, a]];
  for (const [p, q] of sens(s1)) {
    for (const [debut, r] of sens(s2)) {
      if (distance(debut, q) <= tolerance && memeTrait(s3, [r, p], tolerance)) return [p, q, r];
    }
  }
  return null;
}

/**
 * Vrai si la réponse est juste. Règles : pas de trait en trop (sauf un trait de construction pour une parallèle
 * ou une perpendiculaire) ; repasser sur un segment de la figure ne compte pas ; les cercles ne comptent que si
 * la tâche en attend (sinon ce sont des traits de construction).
 */
export function corrigerGeometrie(exercice: Geometrie, reponse: ReponseGeometrie): boolean {
  const tolD = exercice.tolerance?.distance ?? TOLERANCE_DISTANCE;
  const tolA = exercice.tolerance?.angle ?? TOLERANCE_ANGLE;
  const tache = exercice.tache;

  switch (tache.sorte) {
    case 'tracer': {
      const traits = traitsNouveaux(exercice, reponse, tolD);
      const cerclesOk = !tache.cercles?.length
        || memesEnsembles(reponse.cercles, tache.cercles, (c, d) => memeCercle(c, d, tolD));
      return traits.length + reponse.cercles.length > 0
        && memesEnsembles(traits, tache.segments ?? [], (s, t) => memeTrait(s, t, tolD))
        && cerclesOk;
    }
    case 'parallele':
    case 'perpendiculaire': {
      const a = pointNomme(exercice.figure, tache.droite[0]);
      const b = pointNomme(exercice.figure, tache.droite[1]);
      const p = pointNomme(exercice.figure, tache.par);
      const traits = traitsNouveaux(exercice, reponse, tolD);
      if (!a || !b || !p || traits.length === 0 || traits.length > 2) return false;
      const cible = tache.sorte === 'parallele' ? 0 : 90;
      return traits.some((t) => longueur(t) >= 1 && distancePointTrait(p, t) <= tolD
        && Math.abs(angleEntreDroites(t, [a, b]) - cible) <= tolA);
    }
    case 'triangle-rectangle': {
      const traits = traitsNouveaux(exercice, reponse, tolD);
      if (traits.length === 0 || traits.length > 3) return false;
      const cotes = [...traitsDeLaFigure(exercice.figure), ...traits];
      const sommetVoulu = tache.angleDroitEn === undefined ? undefined : pointNomme(exercice.figure, tache.angleDroitEn);
      if (tache.angleDroitEn !== undefined && !sommetVoulu) return false;
      for (let i = 0; i < cotes.length; i++) {
        for (let j = i + 1; j < cotes.length; j++) {
          for (let k = j + 1; k < cotes.length; k++) {
            const trio = [cotes[i], cotes[j], cotes[k]] as [Trait, Trait, Trait];
            if (!traits.every((t) => trio.includes(t))) continue;
            const sommets = sommetsDuTriangle(...trio, tolD);
            if (!sommets) continue;
            const [p, q, r] = sommets;
            const aire = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
            if (aire < 0.5) continue;
            const angleDroit = ([[r, p, q], [p, q, r], [q, r, p]] as [Coord, Coord, Coord][]).some(([u, v, w]) =>
              Math.abs(angleAuSommet(u, v, w) - 90) <= tolA && (!sommetVoulu || distance(v, sommetVoulu) <= tolD));
            if (angleDroit) return true;
          }
        }
      }
      return false;
    }
    case 'selectionner': {
      const [choisi] = reponse.selection;
      return reponse.selection.length === 1 && choisi !== undefined && memeElement(choisi, tache.bonne);
    }
    case 'angles-droits':
      return reponse.selection.every((e) => 'angle' in e)
        && memesEnsembles(reponse.selection, tache.bons.map((angle) => ({ angle })), memeElement);
  }
}
