import { describe, expect, it } from 'vitest';
import { jourDeJeu, serieApres } from '../../src/jeu/echauffement';

describe('jour de jeu (change à 4 h)', () => {
  it('3 h 59 appartient encore à la veille', () => {
    expect(jourDeJeu(new Date(2026, 11, 14, 3, 59))).toBe('2026-12-13');
  });

  it('4 h 00 appartient au jour même', () => {
    expect(jourDeJeu(new Date(2026, 11, 14, 4, 0))).toBe('2026-12-14');
  });

  it('23 h 59 reste le jour même', () => {
    expect(jourDeJeu(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14');
  });

  it('passe le changement d\'année', () => {
    expect(jourDeJeu(new Date(2027, 0, 1, 2, 0))).toBe('2026-12-31');
  });
});

describe('série d\'échauffements', () => {
  it('première fois : série de 1', () => {
    expect(serieApres(null, 0, '2026-12-14')).toBe(1);
  });

  it('le lendemain : la série continue', () => {
    expect(serieApres('2026-12-13', 4, '2026-12-14')).toBe(5);
  });

  it('la série continue à travers un changement de mois, d\'année et un 29 février', () => {
    expect(serieApres('2026-12-31', 9, '2027-01-01')).toBe(10);
    expect(serieApres('2028-02-29', 2, '2028-03-01')).toBe(3);
  });

  it('un jour manqué : la série repart à 1', () => {
    expect(serieApres('2026-12-12', 6, '2026-12-14')).toBe(1);
  });

  it('un long trou : la série repart à 1', () => {
    expect(serieApres('2026-10-01', 30, '2026-12-14')).toBe(1);
  });

  it('refait le même jour : la série ne bouge pas', () => {
    expect(serieApres('2026-12-14', 5, '2026-12-14')).toBe(5);
  });
});
