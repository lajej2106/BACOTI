import { describe, expect, it } from 'vitest';
import { estValide, noteSur20 } from '../../src/jeu/note';

describe('note sur 20', () => {
  it.each([
    [7, 10, 14],
    [0, 10, 0],
    [10, 10, 20],
    [1, 10, 2],
    [5, 8, 12.5],
  ])('%i bonnes sur %i cases = %f', (bonnes, cases, attendu) => {
    expect(noteSur20(bonnes, cases)).toBe(attendu);
  });

  it('arrondit au demi-point le plus proche', () => {
    expect(noteSur20(2, 3)).toBe(13.5); // 13,33
    expect(noteSur20(1, 3)).toBe(6.5); // 6,67
    expect(noteSur20(3, 7)).toBe(8.5); // 8,57
    expect(noteSur20(4, 7)).toBe(11.5); // 11,43
  });
});

describe('validation selon l\'intensité', () => {
  it('Normal : 12 valide, 11,5 non', () => {
    expect(estValide('normal', 12)).toBe(true);
    expect(estValide('normal', 11.5)).toBe(false);
    expect(estValide('normal', 20)).toBe(true);
  });

  it('Bouillant : 18 valide, 17,5 non', () => {
    expect(estValide('bouillant', 18)).toBe(true);
    expect(estValide('bouillant', 17.5)).toBe(false);
    expect(estValide('bouillant', 12)).toBe(false);
  });

  it('Feu : 12 valide, 11,5 non', () => {
    expect(estValide('feu', 12)).toBe(true);
    expect(estValide('feu', 11.5)).toBe(false);
  });
});
