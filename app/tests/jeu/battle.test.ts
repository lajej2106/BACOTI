import { describe, expect, it } from 'vitest';
import { MANCHES, chronoDuTour, ordreDesTours, reglesDesJoueurs, vainqueur } from '../../src/jeu/battle';

describe('battle : tours', () => {
  it('5 manches par joueur', () => {
    expect(MANCHES).toBe(5);
  });

  it('les joueurs jouent à tour de rôle, 2 × manches tours', () => {
    expect(ordreDesTours()).toEqual([0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
    expect(ordreDesTours(2)).toEqual([0, 1, 0, 1]);
  });
});

describe('battle : règles des joueurs', () => {
  it('sans handicap : les deux ont la classe la plus haute, coefficient 1', () => {
    expect(reglesDesJoueurs(['ce1', '5e'], false)).toEqual([
      { niveau: '5e', coefChrono: 1 },
      { niveau: '5e', coefChrono: 1 },
    ]);
    expect(reglesDesJoueurs(['3e', 'cp'], false)).toEqual([
      { niveau: '3e', coefChrono: 1 },
      { niveau: '3e', coefChrono: 1 },
    ]);
  });

  it('avec handicap : chacun sa classe, le plus jeune a un coefficient 1,5', () => {
    expect(reglesDesJoueurs(['cm1', '6e'], true)).toEqual([
      { niveau: 'cm1', coefChrono: 1.5 },
      { niveau: '6e', coefChrono: 1 },
    ]);
    expect(reglesDesJoueurs(['6e', 'cm1'], true)).toEqual([
      { niveau: '6e', coefChrono: 1 },
      { niveau: 'cm1', coefChrono: 1.5 },
    ]);
  });

  it('avec handicap et classes égales : 1 et 1', () => {
    expect(reglesDesJoueurs(['ce2', 'ce2'], true)).toEqual([
      { niveau: 'ce2', coefChrono: 1 },
      { niveau: 'ce2', coefChrono: 1 },
    ]);
  });
});

describe('battle : chrono', () => {
  it('applique le coefficient et arrondit', () => {
    expect(chronoDuTour(20, 1)).toBe(20);
    expect(chronoDuTour(20, 1.5)).toBe(30);
    expect(chronoDuTour(15, 1.5)).toBe(23);
  });

  it('sans chrono, reste sans chrono', () => {
    expect(chronoDuTour(undefined, 1.5)).toBeUndefined();
  });
});

describe('battle : vainqueur', () => {
  it('le plus haut score gagne', () => {
    expect(vainqueur([4, 2])).toBe(0);
    expect(vainqueur([1, 5])).toBe(1);
  });

  it('égalité : personne', () => {
    expect(vainqueur([3, 3])).toBeNull();
    expect(vainqueur([0, 0])).toBeNull();
  });
});
