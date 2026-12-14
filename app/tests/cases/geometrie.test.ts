import { describe, expect, it } from 'vitest';
import { corrigerGeometrie } from '../../src/cases/geometrie/correction';
import type { Coord, ElementGeo, FigureGeo, Geometrie, TacheGeo, Trait } from '../../src/cases/geometrie/types';

const exercice = (figure: FigureGeo, tache: TacheGeo, tolerance?: Geometrie['tolerance']): Geometrie => ({
  id: 'CM2-MA-GEO-N-01', intensite: 'normal', type: 'geometrie', attendu: 'x', source: 'x', consigne: 'x',
  indice: 'x', explication: 'x', verification: 'x', statut: 'brouillon', figure, tache, tolerance,
});
const juste = (e: Geometrie, segments: Trait[] = [], selection: ElementGeo[] = []) =>
  corrigerGeometrie(e, { segments, cercles: [], selection });

describe('perpendiculaire à (AB) par C', () => {
  // AB va de (1;1) à (7;4) : direction (6;3). Perpendiculaire par C(3;5) : direction (1;-2), 2x1 + 1x(-2) = 0.
  const e = exercice(
    { largeur: 9, hauteur: 8, points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 7, y: 4 }, { nom: 'C', x: 3, y: 5 }], segments: [['A', 'B']] },
    { sorte: 'perpendiculaire', droite: ['A', 'B'], par: 'C' },
  );
  const bon: Trait = [[3, 5], [4, 3]];

  it('trait juste par C : accepté', () => expect(juste(e, [bon])).toBe(true));
  it('trait parallèle à (AB) (mauvais angle) : refusé', () => expect(juste(e, [[[3, 5], [5, 6]]])).toBe(false));
  it('trait perpendiculaire qui ne passe pas par C : refusé', () => expect(juste(e, [[[4, 6], [5, 4]]])).toBe(false));
  it('aucun trait : refusé', () => expect(juste(e, [])).toBe(false));
  it('deux traits dont un bon (construction admise) : accepté', () => expect(juste(e, [[[4, 3], [6, 3]], bon])).toBe(true));
  it('trois traits : refusé', () => expect(juste(e, [[[4, 3], [6, 3]], [[1, 5], [2, 5]], bon])).toBe(false));
  it('trait de moins d\'un carreau : refusé', () => expect(juste(e, [[[3, 5], [3.4, 4.2]]])).toBe(false));

  // Trait de 2,5 carreaux partant de C décalé de `decalage` le long de (AB), tourné de `ecart` degrés.
  const trait = (decalage: number, ecart: number): Trait => {
    const u = [2 / Math.sqrt(5), 1 / Math.sqrt(5)];
    const angle = Math.atan2(-2, 1) + (ecart * Math.PI) / 180;
    const depart: Coord = [3 + u[0]! * decalage, 5 + u[1]! * decalage];
    return [depart, [depart[0] + 2.5 * Math.cos(angle), depart[1] + 2.5 * Math.sin(angle)]];
  };
  it('écart d\'angle de 4° (tolérance 5°) : accepté', () => expect(juste(e, [trait(0, 4)])).toBe(true));
  it('écart d\'angle de 6° : refusé', () => expect(juste(e, [trait(0, 6)])).toBe(false));
  it('trait à 0,2 carreau de C (tolérance 0,3) : accepté', () => expect(juste(e, [trait(0.2, 0)])).toBe(true));
  it('trait à 0,4 carreau de C : refusé', () => expect(juste(e, [trait(0.4, 0)])).toBe(false));
});

describe('tracer', () => {
  const e = exercice(
    { largeur: 6, hauteur: 6, points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 3, y: 1 }], segments: [['A', 'B']] },
    { sorte: 'tracer', segments: [[[1, 3], [3, 3]]], cercles: [{ centre: [4, 4], rayon: 1 }] },
  );
  const attendu: Trait = [[1, 3], [3, 3]];
  const cercle = (rayon: number) => corrigerGeometrie(e, { segments: [attendu], cercles: [{ centre: [4, 4], rayon }], selection: [] });

  it('segment et cercle attendus : accepté', () => expect(cercle(1)).toBe(true));
  it('cercle de rayon 1,2 (tolérance 0,3) : accepté', () => expect(cercle(1.2)).toBe(true));
  it('cercle de rayon 1,5 : refusé', () => expect(cercle(1.5)).toBe(false));
  it('segment manquant : refusé', () => expect(corrigerGeometrie(e, { segments: [], cercles: [{ centre: [4, 4], rayon: 1 }], selection: [] })).toBe(false));
  it('trait en trop : refusé', () => {
    const r = { segments: [attendu, [[1, 5], [3, 5]] as Trait], cercles: [{ centre: [4, 4] as Coord, rayon: 1 }], selection: [] };
    expect(corrigerGeometrie(e, r)).toBe(false);
  });
  it('trait repassant sur la figure : ignoré', () => {
    const r = { segments: [attendu, [[1, 1], [3, 1]] as Trait], cercles: [{ centre: [4, 4] as Coord, rayon: 1 }], selection: [] };
    expect(corrigerGeometrie(e, r)).toBe(true);
  });
});

describe('triangle-rectangle', () => {
  // A(1;1) B(5;1) C(1;4) : AB = 4, AC = 3, BC = 5, 3² + 4² = 5², angle droit en A.
  const figure: FigureGeo = { largeur: 8, hauteur: 8, points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 5, y: 1 }, { nom: 'C', x: 1, y: 4 }] };
  const ferme: Trait[] = [[[1, 1], [5, 1]], [[5, 1], [1, 4]], [[1, 4], [1, 1]]];

  it('triangle rectangle fermé : accepté', () => expect(juste(exercice(figure, { sorte: 'triangle-rectangle' }), ferme)).toBe(true));
  it('triangle ouvert (2 côtés) : refusé', () => expect(juste(exercice(figure, { sorte: 'triangle-rectangle' }), ferme.slice(0, 2))).toBe(false));
  it('angle droit demandé en A, bien en A : accepté', () => expect(juste(exercice(figure, { sorte: 'triangle-rectangle', angleDroitEn: 'A' }), ferme)).toBe(true));
  it('angle droit demandé en B, mais il est en A : refusé', () => expect(juste(exercice(figure, { sorte: 'triangle-rectangle', angleDroitEn: 'B' }), ferme)).toBe(false));
  it('triangle fermé non rectangle : refusé', () => {
    // A(1;1) B(5;1) C(2;4) : produits scalaires en A = 4, en B = 12, en C = 6, jamais 0.
    const f: FigureGeo = { ...figure, points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 5, y: 1 }, { nom: 'C', x: 2, y: 4 }] };
    const t: Trait[] = [[[1, 1], [5, 1]], [[5, 1], [2, 4]], [[2, 4], [1, 1]]];
    expect(juste(exercice(f, { sorte: 'triangle-rectangle' }), t)).toBe(false);
  });
  it('triangle rectangle plus un trait en trop : refusé', () => {
    expect(juste(exercice(figure, { sorte: 'triangle-rectangle' }), [...ferme, [[2, 2], [3, 3]]])).toBe(false);
  });
});

describe('selectionner l\'hypoténuse [B,C]', () => {
  const figure: FigureGeo = {
    largeur: 8, hauteur: 8, points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 5, y: 1 }, { nom: 'C', x: 1, y: 4 }],
    segments: [['A', 'B'], ['B', 'C'], ['C', 'A']],
  };
  const e = exercice(figure, { sorte: 'selectionner', bonne: { segment: ['B', 'C'] } });

  it('[B,C] : accepté', () => expect(juste(e, [], [{ segment: ['B', 'C'] }])).toBe(true));
  it('[C,B] (autre sens) : accepté', () => expect(juste(e, [], [{ segment: ['C', 'B'] }])).toBe(true));
  it('[A,B] : refusé', () => expect(juste(e, [], [{ segment: ['A', 'B'] }])).toBe(false));
  it('deux éléments dont le bon : refusé', () => expect(juste(e, [], [{ segment: ['B', 'C'] }, { segment: ['A', 'B'] }])).toBe(false));
  it('rien de touché : refusé', () => expect(juste(e, [], [])).toBe(false));
});

describe('angles-droits', () => {
  // Rectangle ABCD plus la diagonale AC : droits en A, B, C, D ; l'angle (B, A, C) n'est pas droit.
  const figure: FigureGeo = {
    largeur: 8, hauteur: 8,
    points: [{ nom: 'A', x: 1, y: 1 }, { nom: 'B', x: 5, y: 1 }, { nom: 'C', x: 5, y: 4 }, { nom: 'D', x: 1, y: 4 }],
    segments: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['A', 'C']],
  };
  const e = exercice(figure, { sorte: 'angles-droits', bons: [['B', 'A', 'D'], ['A', 'B', 'C']] });
  const bonA: ElementGeo = { angle: ['B', 'A', 'D'] };
  const bonB: ElementGeo = { angle: ['A', 'B', 'C'] };

  it('exactement les angles attendus : accepté', () => expect(juste(e, [], [bonA, bonB])).toBe(true));
  it('ordre des angles marqués sans importance : accepté', () => expect(juste(e, [], [bonB, bonA])).toBe(true));
  it('angle attendu manquant : refusé', () => expect(juste(e, [], [bonA])).toBe(false));
  it('angle droit en plus (C) : refusé', () => expect(juste(e, [], [bonA, bonB, { angle: ['B', 'C', 'D'] }])).toBe(false));
  it('angle non droit marqué (B, A, C) à la place : refusé', () => expect(juste(e, [], [bonA, { angle: ['B', 'A', 'C'] }])).toBe(false));
});
